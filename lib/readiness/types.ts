// Readiness (Irene, 21/12/2026: "ok al nombre de readiness. construyelo"; docs/base-readiness.md). Pure types and sums:
// the sources, the engine and the screens use the same ones.
//
// Every check is a list of FACTS: one for each person or child counted. A fact is in one of four standings:
//   - valid: done, signed and in date.
//   - soon: still valid today but it ends in the next 30 days. COUNTS AS VALID (Irene, 21/12/2026: "si, es completado").
//   - progress: somebody is working on it (a draft, with the coordinator, waiting for the parent, to be checked). Not
//     complete yet.
//   - gap: missing or overdue (Irene: "un nino nuevo que aun no tiene plan, o dues"). Not complete.
// The percentage of a tile is (valid + soon) / all.

export type Standing = "valid" | "soon" | "progress" | "gap";
export const STANDINGS: Standing[] = ["valid", "soon", "progress", "gap"];

/** The words on screen: the four of the colour legend of Risk Assessments (Irene, 23/12/2026). The keys keep their names. */
export const STANDING_LABEL: Record<Standing, string> = {
  valid: "All good",
  soon: "Renewal soon",
  progress: "In progress",
  gap: "Action needed",
};

export type Tally = Record<Standing, number>;

export type AreaKey = "people" | "children" | "safety" | "service";

/** The areas in the order they show. Safety and Service have no check yet: they show when a source gives one. */
export const AREAS: { key: AreaKey; label: string; one: string; many: string }[] = [
  { key: "people", label: "People", one: "person", many: "people" },
  { key: "children", label: "Children", one: "child", many: "children" },
  { key: "safety", label: "Safety", one: "home", many: "homes" },
  { key: "service", label: "Governance", one: "the whole service", many: "the whole service" },
];

/** One person or child counted in a check. */
export type Fact = {
  id: string;
  /** The person or the child this is about. */
  subjectId: string;
  subject: string;
  /** Who looks after it: the educator(s) of a child. */
  owner: string;
  standing: Standing;
  /** What it says now: "Signed", "Waiting for signatures", "No plan", "Expired"... */
  state: string;
  /** The day it ends, YYYY-MM-DD. */
  until: string | null;
  /** Who has the next move. */
  with: string;
  /** Where to open it. */
  href: string;
};

export type Check = {
  /** Unique, in the address: /analytics/<key>. */
  key: string;
  area: AreaKey;
  title: string;
  /** Required by the service or only recommended. */
  level: "required" | "recommended";
  /** Its gaps are shown apart whatever the percentage (Critical gaps). */
  critical: boolean;
  /** Why a gap here matters (only for critical checks). */
  consequence?: string;
  /** Who is counted: "people asked for it", "children with a medical condition". */
  counts: string;
  /** "person", "child" or "policy": which column the list calls it. */
  subjectKind: "person" | "child" | "policy";
  /** The menu it comes from (label and link for the drill). */
  entryKey: string;
  facts: Fact[];
};

export function tally(facts: { standing: Standing }[]): Tally {
  const t: Tally = { valid: 0, soon: 0, progress: 0, gap: 0 };
  for (const f of facts) t[f.standing]++;
  return t;
}

export const sumOf = (t: Tally) => t.valid + t.soon + t.progress + t.gap;
/** Valid today = valid + expiring soon. */
export const validOf = (t: Tally) => t.valid + t.soon;
export const percentOf = (t: Tally) => (sumOf(t) ? Math.round((validOf(t) / sumOf(t)) * 100) : 0);

const ORDER: Record<Standing, number> = { valid: 0, soon: 1, progress: 2, gap: 3 };
/** The worst of several standings (a child with two plans is as ready as the worse one). */
export const worstOf = (standings: Standing[]): Standing =>
  standings.reduce<Standing>((w, s) => (ORDER[s] > ORDER[w] ? s : w), "valid");

/** The worst standing of a tally: the colour of the top of a tile. */
export function worstOfTally(t: Tally): Standing {
  return t.gap ? "gap" : t.progress ? "progress" : t.soon ? "soon" : "valid";
}

export type AttentionItem = { id: string; subject: string; text: string; href: string };
export type Attention = Record<"gap" | "soon" | "progress", AttentionItem[]>;

/** What needs attention, one line per person or child (not per check): "First aid, CPR and 2 more". */
export function attentionOf(checks: Check[]): Attention {
  const out: Attention = { gap: [], soon: [], progress: [] };
  for (const standing of ["gap", "soon", "progress"] as const) {
    const bySubject = new Map<string, { subject: string; href: string; items: string[] }>();
    for (const c of checks) {
      for (const f of c.facts) {
        if (f.standing !== standing) continue;
        const entry = bySubject.get(f.subjectId) ?? { subject: f.subject, href: f.href, items: [] };
        entry.items.push(c.title);
        bySubject.set(f.subjectId, entry);
      }
    }
    out[standing] = [...bySubject.entries()]
      .sort((a, b) => b[1].items.length - a[1].items.length || a[1].subject.localeCompare(b[1].subject))
      .map(([id, e]) => ({
        id: `${standing}:${id}`,
        subject: e.subject,
        href: e.href,
        text: e.items.length <= 3 ? e.items.join(", ") : `${e.items.slice(0, 2).join(", ")} and ${e.items.length - 2} more`,
      }));
  }
  return out;
}
