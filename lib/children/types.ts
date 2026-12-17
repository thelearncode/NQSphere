// Children and Parents: what the server and the screens share (docs/base-ninos-padres.md, Irene, 05/12/2026).
// Pure data and small rules, no database: lib/children/read.ts reads, lib/children/actions.ts changes.

/** What the person logged in may do with a child (public.child_access). */
export type ChildAccess = "edit" | "view" | "care" | "parent";

export const DAYS = [
  { key: "mon", label: "Mon", short: "M" },
  { key: "tue", label: "Tue", short: "T" },
  { key: "wed", label: "Wed", short: "W" },
  { key: "thu", label: "Thu", short: "T" },
  { key: "fri", label: "Fri", short: "F" },
  { key: "sat", label: "Sat", short: "S" },
  { key: "sun", label: "Sun", short: "S" },
] as const;
export type DayKey = (typeof DAYS)[number]["key"];
export const DAY_KEYS: string[] = DAYS.map((d) => d.key);

export const RELATIONSHIPS = [
  { key: "mother", label: "Mother" },
  { key: "father", label: "Father" },
  { key: "guardian", label: "Guardian" },
  { key: "grandparent", label: "Grandparent" },
  { key: "other", label: "Other" },
] as const;
export type Relationship = (typeof RELATIONSHIPS)[number]["key"];

/**
 * The six ticks the law asks for each adult of a child (Reg 160; Irene, 05/12/2026), in the order of the table.
 * `short`: the header of the column.
 */
export const TICKS = [
  { key: "parent_guardian", label: "Parent or guardian", short: "Parent", help: "Has parental responsibility. Can sign for the child." },
  { key: "emergency_contact", label: "Emergency contact", short: "Emergency", help: "Called if the parents can't be reached." },
  { key: "can_collect", label: "Can collect", short: "Collect", help: "Authorised nominee." },
  { key: "medical_treatment", label: "Can consent to medical treatment", short: "Medical", help: "A doctor, a hospital, an ambulance." },
  { key: "medication", label: "Can authorise medication", short: "Medication", help: "Signs the medication forms." },
  { key: "outings", label: "Can authorise outings", short: "Outings", help: "Excursions and regular outings." },
] as const;
export type TickKey = (typeof TICKS)[number]["key"];

/**
 * The documents a child may need (Irene, 06/12/2026: "en riskcare teníamos unos checks… esto nos permite perseguir que
 * esos documentos se hagan"). Ticking one says "this child needs it"; it never creates the document. Each document is
 * made in its own menu (`button` = the key in lib/children/buttons.ts): a child that needs one and does not have it is
 * what the coordinator chases. Table child_needs: one open row per child and document, with since when.
 */
export const NEEDS = [
  { key: "medical_condition", label: "Medical condition plan", short: "Medical", button: "medical-conditions" },
  { key: "individual_support", label: "Individual support plan", short: "Support", button: "individual-support" },
  { key: "parent_requirements", label: "Parent requirements", short: "Parent req.", button: "parent-requirements" },
  { key: "court_order", label: "Court order or parenting plan", short: "Court order", button: "court-order" },
] as const;
export type NeedKey = (typeof NEEDS)[number]["key"];

/** A document the child needs now, and since when (YYYY-MM-DD). */
export type ChildNeed = { need: NeedKey; since: string };

/** One adult of one child (table child_contacts). */
export type ChildLink = {
  relationship: Relationship;
  relationshipOther: string | null;
  livesWith: boolean;
  mustNotCollect: boolean;
  mustNotCollectNote: string | null;
  /** false = a court order: they see nothing of this child in the app (child_contacts.sees_child). null = not answered yet. */
  seesChild: boolean | null;
} & Record<TickKey, boolean>;

export function relationshipLabel(l: Pick<ChildLink, "relationship" | "relationshipOther">): string {
  if (l.relationship === "other") return l.relationshipOther || "Other";
  return RELATIONSHIPS.find((r) => r.key === l.relationship)?.label ?? "Other";
}

/** One row of Cared for by (table child_care). Dates YYYY-MM-DD; times HH:MM. */
export type CareRow = {
  id: string;
  educatorId: string;
  educatorName: string;
  days: string[];
  startTime: string | null;
  endTime: string | null;
  startsOn: string;
  endsOn: string | null;
};

export type ChildStatus = "starting" | "active" | "leaving" | "left" | "none";

export const STATUS_LABEL: Record<ChildStatus, { label: string; tone: "neutral" | "accent" | "ok" | "warn" | "bad" }> = {
  starting: { label: "Starting", tone: "accent" },
  active: { label: "Active", tone: "ok" },
  leaving: { label: "Leaving", tone: "warn" },
  left: { label: "Left", tone: "neutral" },
  none: { label: "No educator", tone: "bad" },
};

/**
 * The status of a child, from the dates of Cared for by, never ticked by hand (Irene, 05/12/2026): Starting (starts
 * on a later date), Active, Leaving (has a last day) and Left. `day`: the first day (Starting) or the last day
 * (Leaving, Left).
 */
export function childStatus(rows: Pick<CareRow, "startsOn" | "endsOn">[], today: string): { status: ChildStatus; day: string | null } {
  if (rows.length === 0) return { status: "none", day: null };
  const current = rows.filter((r) => r.startsOn <= today && (!r.endsOn || r.endsOn >= today));
  const future = rows.filter((r) => r.startsOn > today);
  if (current.length) {
    const open = [...current, ...future];
    if (open.some((r) => !r.endsOn)) return { status: "active", day: null };
    return { status: "leaving", day: open.map((r) => r.endsOn!).sort().at(-1)! };
  }
  if (future.length) return { status: "starting", day: future.map((r) => r.startsOn).sort()[0] };
  return { status: "left", day: rows.map((r) => r.endsOn ?? "").sort().at(-1) || null };
}

/** The rows that count today or later (not the ones that ended). */
export const openRows = <T extends Pick<CareRow, "endsOn">>(rows: T[], today: string) =>
  rows.filter((r) => !r.endsOn || r.endsOn >= today);

/** "3 years 4 months" (the file) or "3 y 4 m" (the list), on this day. null without a date of birth. */
export function ageOf(dateOfBirth: string | null, today: string, short = false): string | null {
  if (!dateOfBirth) return null;
  const [by, bm, bd] = dateOfBirth.split("-").map(Number);
  const [ty, tm, td] = today.split("-").map(Number);
  let months = (ty - by) * 12 + (tm - bm) - (td < bd ? 1 : 0);
  if (months < 0) months = 0;
  const y = Math.floor(months / 12);
  const m = months % 12;
  if (short) return `${y} y ${m} m`;
  const years = y === 0 ? "" : `${y} ${y === 1 ? "year" : "years"}`;
  const mons = `${m} ${m === 1 ? "month" : "months"}`;
  return y === 0 ? mons : m === 0 ? years : `${years} ${mons}`;
}

/** "Mon, Tue and Thu". */
export function daysText(days: string[]): string {
  const labels = DAYS.filter((d) => days.includes(d.key)).map((d) => d.label);
  if (labels.length <= 1) return labels.join("");
  return `${labels.slice(0, -1).join(", ")} and ${labels.at(-1)}`;
}

/** "7:30–17:30", or "" without hours. */
export function hoursText(start: string | null, end: string | null): string {
  const t = (x: string | null) => (x ? x.slice(0, 5).replace(/^0/, "") : "");
  if (!start && !end) return "";
  return `${t(start) || "?"}–${t(end) || "?"}`;
}

export const fullName = (p: { firstName: string; lastName: string }) => `${p.firstName} ${p.lastName}`.trim();
