// Governance > Procedures (docs/base-procedimientos.md). Pure types and rules, shared by the server and the screens.
//
// A procedure is a list of steps. A step of the app keeps the words of the app (`base`, from the guide of its module)
// and, when the service changed them, its own words (`own`). A step the service wrote has only `own`. What the app
// writes is only a part of the procedure: the service changes anything, hides steps and adds its own (Irene, 09/12/2026).
// A published version never changes by itself: when the app would now write something else, it waits for who manages.

/**
 * What a step says. `why`: the reason for the step, so a new person understands it and not only what to press (Irene,
 * 10/12/2026: "no solo lo que tú haces, sino el porqué... es el procedimiento global").
 */
export type Words = { title: string; why: string; who: string; where: string; does: string[]; then: string };

/** A step as a guide of the app writes it. Every one says why (Irene, 13/12/2026). */
export type GuideStep = Words & { key: string };

export type Step = {
  /** The key of the step in the guide of the app; null for a step of the service. */
  app: string | null;
  /** The words of the app when this was written. */
  base: Words | null;
  /** The words of the service; null = the ones of the app. */
  own: Words | null;
  /** "We do not do this": the team does not see it. */
  hidden: boolean;
  /**
   * The words NQSphere published for this service (Irene publishes each service's procedure, 13/12/2026). It tells
   * what the service changed afterwards from what was written for it; missing in a step the service added.
   */
  nq?: Words | null;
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
  steps: GuideStep[];
  /** How the steps follow each other, for the diagram: every procedure of the app has one (Irene, 13/12/2026). */
  flow: FlowLane[];
};

/**
 * The diagram of a procedure of the app, written in its guide (Irene, 10/12/2026: the review cycle is another start, a
 * loop over each policy; a step that is done only "if" is drawn after its question). Each lane has its own Start and
 * goes down. `step`: a step of the procedure (its key in the guide; its number in the paper). `box`: something done
 * that is not a step of its own. `ask`: a question; "down" goes on, "side" goes to the right and then to `to`:
 * "end" (an End of its own), "rejoin" (back to the line after the next item) or "back" (up again: to the step `back` of
 * the lane, or to its first item).
 */
export type FlowItem<S = string> =
  | { step: S }
  | { box: string }
  | { ask: string; down: string; side: string; sideBox?: string; to: "end" | "rejoin" | "back"; back?: S };
export type FlowLane<S = string> = { start: string; items: FlowItem<S>[] };

/** A procedure ready for paper (components/procedures/print-procedure.tsx). */
export type ProcedurePaper = {
  serviceName: string;
  title: string;
  line: string;
  /** The line at the top of every sheet. */
  running: string;
  /** Label and value: version, dates, who sees it. */
  facts: [string, string][];
  intro: string;
  steps: Words[];
  /** The flow of the guide, with each step as its number from 0 in `steps`; null = one step after the other. */
  flow: FlowLane<number>[] | null;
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
export const EMPTY_WORDS: Words = { title: "", why: "", who: "", where: "", does: [], then: "" };

/** What the team reads in a step. */
export const wordsOf = (s: Step): Words => s.own ?? s.base ?? EMPTY_WORDS;

export const sameWords = (a: Words, b: Words) =>
  a.title === b.title && a.why === b.why && a.who === b.who && a.where === b.where && a.then === b.then && a.does.join("\n") === b.does.join("\n");

/** Whether the service itself wrote or rewrote a published step, so it is not NQSphere's text. */
// A step of the app without words of its own only follows the app: nobody in the service wrote it.
export const changedByService = (s: Step) => (s.nq ? s.own !== null && !sameWords(s.own, s.nq) : !s.app || Boolean(s.own));

/** The words of a step of a guide (or a copy of some words). */
export const guideWords = (g: Omit<Words, "why"> & { why?: string }): Words => ({
  title: g.title,
  why: g.why ?? "",
  who: g.who,
  where: g.where,
  does: [...g.does],
  then: g.then,
});
const wordsFrom = guideWords;

const appStep = (g: GuideStep): Step => ({ app: g.key, base: wordsFrom(g), own: null, hidden: false });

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
  const changed = mine.filter((s) => now.has(s.app!) && s.base && !sameWords(s.base, guideWords(now.get(s.app!)!))).map((s) => s.app!);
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
  // A step the app no longer has goes away by itself, unless the service wrote its own words in it: then it asks
  // (Irene, 10/12/2026: "no me borras los otros").
  const steps = content.steps
    .filter((s) => !s.app || now.has(s.app) || s.own)
    .map((s) => {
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

/**
 * The flow of the guide, while the steps of the app are all there and in its order. The steps the service added are
 * drawn after the one they follow. A service that hid or moved steps of the app gets one step after the other, because
 * the questions of the drawing would no longer be true. Its own words in a step are fine: the diagram takes the title
 * and who from the step as it is.
 */
export function flowOf(guide: Guide | null, keys: (string | null)[]): FlowLane<number>[] | null {
  if (!guide || keys.filter(Boolean).join("|") !== guide.steps.map((s) => s.key).join("|")) return null;
  const at = new Map<string, number>();
  /** The steps of the service, by the step of the app they follow (null: before the first). */
  const added = new Map<string | null, number[]>();
  let last: string | null = null;
  keys.forEach((key, i) => {
    if (key) {
      at.set(key, i);
      last = key;
    } else added.set(last, [...(added.get(last) ?? []), i]);
  });
  const own = (after: string | null) => {
    const list = added.get(after) ?? [];
    added.delete(after); // once, even when the flow passes by that step twice
    return list.map((step) => ({ step }));
  };
  const lanes = guide.flow.map((lane): FlowLane<number> => ({
    start: lane.start,
    items: lane.items.flatMap((it): FlowItem<number>[] => {
      if ("step" in it) return [{ step: at.get(it.step)! }, ...own(it.step)];
      if ("box" in it) return [it];
      return [{ ...it, back: it.back === undefined ? undefined : at.get(it.back) }];
    }),
  }));
  lanes[0]?.items.unshift(...own(null));
  return lanes;
}

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

function cleanWords(raw: unknown): Words | null {
  if (typeof raw !== "object" || raw === null) return null;
  const w = raw as Record<string, unknown>;
  return {
    title: text(w.title, TITLE_MAX),
    why: text(w.why, LINE_MAX * 2),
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
    const nq = cleanWords(s.nq);
    steps.push({ app, base, own, hidden: s.hidden === true, ...(nq ? { nq } : {}) });
  }
  return { intro: text(input.intro, INTRO_MAX), steps };
}
