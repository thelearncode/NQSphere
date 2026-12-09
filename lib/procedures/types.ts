// Governance > Procedures (docs/base-procedimientos.md). Pure types and rules, shared by the server and the screens.
//
// A procedure is a list of steps. A step of the app keeps the words of the app (`base`, from the guide of its module)
// and, when the service changed them, its own words (`own`). A step the service wrote has only `own`. What the app
// writes is only a part of the procedure: the service changes anything, hides steps and adds its own (Irene, 09/12/2026).
// A published version never changes by itself: when the app would now write something else, it waits for who manages.

/** What a step says. */
export type Words = { title: string; who: string; where: string; does: string[]; then: string };

export type Step = {
  /** The key of the step in the guide of the app; null for a step of the service. */
  app: string | null;
  /** The words of the app when this was written. */
  base: Words | null;
  /** The words of the service; null = the ones of the app. */
  own: Words | null;
  /** "We do not do this": the team does not see it. */
  hidden: boolean;
};

export type Content = {
  intro: string;
  steps: Step[];
};

/** What a module of the app says about how it works, for this service today (lib/<module>/guide.ts). */
export type Guide = {
  key: string;
  title: string;
  area: string;
  intro: string;
  /** Who can see it until the service changes it. */
  roles: string[];
  steps: (Words & { key: string })[];
};

export const TITLE_MAX = 120;
export const AREA_MAX = 60;
export const INTRO_MAX = 2000;
export const LINE_MAX = 600;
export const LINES_MAX = 40;
export const STEPS_MAX = 60;
export const NOTE_MAX = 500;
/** A review of a hand-written procedure shows in To do this many days before its date. */
export const REVIEW_SOON_DAYS = 30;

export const EMPTY_CONTENT: Content = { intro: "", steps: [] };
export const EMPTY_WORDS: Words = { title: "", who: "", where: "", does: [], then: "" };

/** What the team reads in a step. */
export const wordsOf = (s: Step): Words => s.own ?? s.base ?? EMPTY_WORDS;

export const sameWords = (a: Words, b: Words) =>
  a.title === b.title && a.who === b.who && a.where === b.where && a.then === b.then && a.does.join("\n") === b.does.join("\n");

const wordsFrom = (g: Words): Words => ({ title: g.title, who: g.who, where: g.where, does: [...g.does], then: g.then });

const appStep = (g: Words & { key: string }): Step => ({ app: g.key, base: wordsFrom(g), own: null, hidden: false });

/** A procedure of the app that nobody has touched yet. */
export const startFrom = (guide: Guide): Content => ({ intro: guide.intro, steps: guide.steps.map(appStep) });

export type Changes = {
  /** Steps the app now writes differently. */
  changed: string[];
  /** Steps of the app this procedure does not have. */
  added: string[];
  /** Steps of this procedure the app no longer has (turned off, or gone). */
  removed: string[];
  /** The app now puts its steps in another order. */
  reordered: boolean;
};

export function changesOf(content: Content, guide: Guide): Changes {
  const now = new Map(guide.steps.map((s) => [s.key, s]));
  const mine = content.steps.filter((s) => s.app !== null);
  const have = new Set(mine.map((s) => s.app!));
  const changed = mine.filter((s) => now.has(s.app!) && s.base && !sameWords(s.base, now.get(s.app!)!)).map((s) => s.app!);
  const added = guide.steps.filter((s) => !have.has(s.key)).map((s) => s.key);
  const removed = mine.filter((s) => !now.has(s.app!)).map((s) => s.app!);
  const kept = mine.map((s) => s.app!).filter((k) => now.has(k));
  const usual = guide.steps.map((s) => s.key).filter((k) => have.has(k));
  return { changed, added, removed, reordered: kept.join() !== usual.join() };
}

export const countChanges = (c: Changes) => c.changed.length + c.added.length + c.removed.length + (c.reordered ? 1 : 0);

/**
 * What the editor opens with: the procedure as it was left, brought to how the app works today. A step the service did
 * not rewrite takes the new words by itself (the editor marks it). One it did rewrite keeps its old `base` until who
 * manages chooses "Keep my words" or "Use the new text". New steps come in their place; the ones the app no longer has
 * stay, to be removed or kept as the service's own.
 */
export function bringUpToDate(content: Content, guide: Guide): Content {
  const now = new Map(guide.steps.map((s) => [s.key, s]));
  const steps = content.steps.map((s) => {
    const g = s.app ? now.get(s.app) : undefined;
    return g && !s.own ? { ...s, base: wordsFrom(g) } : s;
  });
  // The steps of the app in the order of today, each one taking with it the service's steps written after it.
  const rank = new Map(guide.steps.map((s, i) => [s.key, i]));
  const head: Step[] = [];
  const groups: { at: number; steps: Step[] }[] = [];
  for (const s of steps) {
    if (s.app && rank.has(s.app)) groups.push({ at: rank.get(s.app)!, steps: [s] });
    else if (groups.length) groups[groups.length - 1].steps.push(s);
    else head.push(s);
  }
  const have = new Set(steps.map((s) => s.app));
  for (const g of guide.steps) if (!have.has(g.key)) groups.push({ at: rank.get(g.key)!, steps: [appStep(g)] });
  groups.sort((a, b) => a.at - b.at);
  return { ...content, steps: [...head, ...groups.flatMap((g) => g.steps)] };
}

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

function cleanWords(raw: unknown): Words | null {
  if (typeof raw !== "object" || raw === null) return null;
  const w = raw as Record<string, unknown>;
  return {
    title: text(w.title, TITLE_MAX),
    who: text(w.who, TITLE_MAX),
    where: text(w.where, TITLE_MAX),
    does: (Array.isArray(w.does) ? w.does : []).map((l) => text(l, LINE_MAX)).filter(Boolean).slice(0, LINES_MAX),
    then: text(w.then, LINE_MAX),
  };
}

/** The content as it may be saved or drawn: known fields only; a step of the service with nothing written is left out. */
export function cleanContent(raw: unknown): Content {
  const input = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
  const steps: Step[] = [];
  const seen = new Set<string>();
  for (const item of Array.isArray(input.steps) ? input.steps.slice(0, STEPS_MAX) : []) {
    const s = (typeof item === "object" && item !== null ? item : {}) as Record<string, unknown>;
    const app = text(s.app, 60) || null;
    const own = cleanWords(s.own);
    const base = app ? cleanWords(s.base) : null;
    if (app) {
      if (!base || seen.has(app)) continue;
      seen.add(app);
    } else if (!own || (!own.title && !own.does.length)) continue;
    steps.push({ app, base, own, hidden: s.hidden === true });
  }
  return { intro: text(input.intro, INTRO_MAX), steps };
}
