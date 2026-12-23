import { addMonths, daysBetween } from "@/lib/forms/dates";
import { newRowId, rowsOf } from "@/lib/forms/table";
import type { Answers, TableRow } from "@/lib/forms/types";
import { libraryTemplate, BASE_TEMPLATE, type LibraryRow, type LibraryTemplate } from "@/lib/risk/library";
import { mapName } from "@/lib/risk/fields";
import { KID_KEYS, levelOf, raType, type KidKey, type RaDoc, type RaRow, type RaStatus, type RowText, type SectionKey, type SignRole, type TypeKey } from "@/lib/risk/types";

// The rules of a risk assessment (docs/base-risk-assessments.md; Irene, 23/12/2026). Pure: the screen shows them and the
// server applies them again before anybody signs.

/** An assessment about to be due: the same warning as the plans of the child. */
export const RENEWAL_DAYS = 30;

export const isExcursion = (type: TypeKey) => raType(type)?.group === "excursion";
export const hasTransport = (type: TypeKey) => raType(type)?.sections.includes("transport") ?? false;

/** A trip by car or bus asks the educator to confirm the restraints. */
export const needsRestraints = (type: TypeKey, answers: Answers) =>
  hasTransport(type) && ["car", "bus"].includes(typeof answers.means === "string" && answers.means ? answers.means : "car");

export const KID_LINES: Record<KidKey, { area: string; hazard: string; injury: string; hint: string }> = {
  medical: {
    area: "Children with a medical condition",
    hazard: "A flare-up or an emergency during the activity",
    injury: "Serious illness, delayed treatment",
    hint: "What you do: what goes with you, who you call, what you check before you start",
  },
  support: {
    area: "Children with a support plan",
    hazard: "A need in the plan is not met (behaviour, mobility, communication)",
    injury: "Distress, injury, a child leaving the group",
    hint: "What you do: what sets it off, what helps, where the child stays",
  },
  requirement: {
    area: "Children with a parent requirement",
    hazard: "Something agreed with the family is not followed",
    injury: "Illness, distress, a broken agreement",
    hint: "What you do: how you remember it on the day (food, sun, sleep, photos)",
  },
  court: {
    area: "Children with a court order",
    hazard: "A person who must not have contact approaches or collects the child",
    injury: "Abduction, harm to the child",
    hint: "What you do: who may collect, what you do if someone turns up, when you call 000",
  },
};

/** Before and after of the four lines about the children. */
export const KID_RATING = { before: "P4", after: "U4" } as const;

const words = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter(Boolean);
export const wordCount = (s: string) => words(s).length;

/** First names that are also everyday words: these only count written with their capital ("Will", not "will"). */
const ALSO_WORDS = new Set("will may hope grace summer rose art mark faith joy love angel sky river ash ray dawn autumn winter april june august holly ivy lily daisy poppy willow olive amber ruby star page day west lee an".split(" "));

/** A child's first name written in a text, or null (no names in an assessment: the parents read it). */
export function nameIn(text: string, names: string[]): string | null {
  const parts = (s: string) => s.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const written = parts(text);
  const exact = new Set(written);
  const any = new Set(written.map((w) => w.toLowerCase()));
  return names.find((n) => parts(n).some((w) => w.length > 1 && (ALSO_WORDS.has(w.toLowerCase()) ? exact.has(w) : any.has(w.toLowerCase())))) ?? null;
}

export const kidDone = (text: string | undefined, names: string[]) => wordCount(text ?? "") >= 5 && !nameIn(text ?? "", names);

const textOf = (r: RowText) => [r.area, r.hazard, r.injury, ...r.controls].join(" ");

/** How many words of a line are not the template's (added or taken out). */
export function changedWords(row: RaRow): number {
  if (!row.base) return 0;
  const left = new Map<string, number>();
  for (const w of words(textOf(row.base))) left.set(w, (left.get(w) ?? 0) + 1);
  let added = 0;
  for (const w of words(textOf(row))) {
    const n = left.get(w) ?? 0;
    if (n > 0) left.set(w, n - 1);
    else added += 1;
  }
  return added + [...left.values()].reduce((a, b) => a + b, 0);
}

/** Hers: added, marked not applicable with why, or changed by five words or more. */
export const isMine = (row: RaRow) => Boolean(row.added || row.na?.trim()) || changedWords(row) >= 5;

export function rowFromLibrary(r: LibraryRow): RaRow {
  const [before, after] = r.rating.split(">");
  return {
    id: newRowId(),
    area: r.area,
    hazard: r.hazard,
    injury: r.injury,
    before,
    after,
    who: r.who,
    when: r.when,
    controls: [...r.controls],
    ...(r.here ? { here: [...r.here] } : {}),
    ...(r.applies ? { applies: r.applies } : {}),
    ...(r.required ? { required: true } : {}),
    base: { area: r.area, hazard: r.hazard, injury: r.injury, controls: [...r.controls] },
  };
}

/** The required lines of the type that an assessment does not have (one started empty). */
export function missingRequired(type: TypeKey, doc: RaDoc): LibraryRow[] {
  const have = new Set(doc.rows.filter((r) => r.required).map((r) => r.area.trim().toLowerCase()));
  return (libraryTemplate(BASE_TEMPLATE[type])?.rows ?? []).filter((r) => r.required && !have.has(r.area.trim().toLowerCase()));
}

const row = (cells: Record<string, string>): TableRow => ({ _id: newRowId(), ...cells }) as TableRow;

/** A new assessment: from a template (the blank of the type or one of the library), or empty (template null). */
export function newDoc(
  type: TypeKey,
  template: LibraryTemplate | null,
  start: { educatorName: string; educatorAddress: string; animals: { name: string; where: string }[] },
): RaDoc {
  const trip = isExcursion(type) || type === "transport";
  const answers: Answers = {};
  // An empty answer is not kept (the same as what saving does), so saving without a change changes nothing.
  const set = (key: string, value: string | undefined) => {
    if (value?.trim()) answers[key] = value.trim();
  };
  set("educator_name", start.educatorName);
  set("educator_address", start.educatorAddress);
  const place = template?.place;
  if (place) {
    set("destination", place.Destination);
    // A casual excursion is on one date: the schedule of the place is not its.
    if (type !== "excursion_casual") set("schedule", place.Schedule);
    set("activities", place.Activities);
    set("water", place["Water hazards"]);
    set("ratio", place.Ratio);
  }
  if (hasTransport(type)) answers.means = "car";
  if (isExcursion(type) || type === "transport") answers.adults = [row({ name: start.educatorName, role: "Educator", counts: "yes" })];
  const supervision = template?.supervision;
  if (supervision) {
    answers.zones = supervision.zones.map(([zone, position, counting]) => row({ zone, position, counting }));
    answers.headcounts = supervision.headcounts.join("\n");
    answers.steps = supervision.steps.join("\n");
  }
  if (type === "animals" && start.animals.length) answers.animals = start.animals.map((a) => row({ animal: a.name, ...(a.where ? { where: a.where } : {}) }));
  const doc: RaDoc = {
    v: 1,
    answers,
    seed: structuredClone(answers),
    stops: place?.Destination ? [{ id: newRowId(), place: template!.name, address: place.Destination, arrive: "", leave: "" }] : [],
    ends: { out: "", back: "" },
    rows: (template?.rows ?? []).map(rowFromLibrary),
    kids: {},
    // Trips come with everything ticked (what is taken); the home checklists do not yet (Irene, 23/12/2026).
    checklist: (template?.checklist ?? []).map((text) => ({ id: newRowId(), text, on: trip })),
    goNoGo: [...(template?.goNoGo ?? [])],
    files: { map: [], photos: [] },
  };
  // A place also gets what the blank of this type requires (a casual excursion: the first visit).
  if (template) doc.rows.unshift(...missingRequired(type, doc).map(rowFromLibrary));
  return doc;
}

/** Family day care (reg 124): one educator, at most 7 children, no more than 4 of them preschool age or under. */
export const FDC_MAX = { children: 7, preschool: 4 } as const;

/**
 * The ratio of a trip, adults to children, out of the number of children and the adults ticked (Irene, 23/12/2026). Other
 * adults do not raise the limit of the educator: `over` says when it is passed.
 */
export function ratioOf(answers: Answers) {
  const count = (v: unknown) => {
    const n = typeof v === "number" || (typeof v === "string" && v.trim()) ? Number(v) : 0;
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  };
  const children = count(answers.children_max);
  const preschool = count(answers.preschool);
  const adults = rowsOf(answers.adults).filter((r) => r.counts === "yes" && (r.name?.trim() || r.role?.trim())).length;
  const common = (a: number, b: number): number => (b ? common(b, a % b) : a);
  const d = adults && children ? common(adults, children) : 1;
  return {
    children,
    preschool,
    adults,
    text: adults && children ? `${adults / d}:${children / d}` : "",
    over: children > FDC_MAX.children || preschool > FDC_MAX.preschool,
  };
}

/** When it stops being valid: 12 months from the day it was made; an excursion on one date, that day (Irene, 26/09/2026). */
export function expiryOf(type: TypeKey, startsOn: string, answers: Answers): string | null {
  const months = raType(type)?.reviewMonths ?? 12;
  if (months === 0) return typeof answers.date === "string" && answers.date ? answers.date : null;
  return addMonths(startsOn, months);
}

export type Blocker = { text: string; section: SectionKey };

/** What stands between an assessment and a signature. The restraints are only the educator's to confirm. */
export function blockersOf(input: {
  type: TypeKey;
  templateKey: string | null;
  doc: RaDoc;
  role: SignRole;
  restraintsOk: boolean;
  /** The kinds of children the educator cares for. */
  kids: KidKey[];
  childNames: string[];
}): Blocker[] {
  const { type, doc } = input;
  const out: Blocker[] = [];
  const answer = (key: string) => (typeof doc.answers[key] === "string" ? (doc.answers[key] as string).trim() : "");

  if (raType(type)?.reviewMonths === 0 && !answer("date")) out.push({ text: "Write the date of the excursion.", section: "details" });
  if (type === "emergency") {
    for (const [key, label] of [["phone_ranger", "local ranger"], ["phone_snake", "snake relocation"], ["phone_supervisor", "nominated supervisor"]] as const) {
      if (!answer(key)) out.push({ text: `Write the phone of the ${label}.`, section: "contacts" });
    }
  }
  if (input.role === "educator" && needsRestraints(type, doc.answers) && !input.restraintsOk) {
    out.push({ text: "Confirm that the seatbelt and restraint requirements are met.", section: "transport" });
  }
  if (doc.rows.length === 0) out.push({ text: "The risk plan has no lines.", section: "risk" });
  if (!input.templateKey) {
    const missing = missingRequired(type, doc).length;
    if (missing) out.push({ text: `${missing === 1 ? "1 line" : `${missing} lines`} your service requires ${missing === 1 ? "is" : "are"} not in the plan.`, section: "risk" });
  }
  for (const r of doc.rows) {
    if (!r.na && levelOf(r.after) === "Very high") out.push({ text: `"${r.area}" is still Very high after the controls.`, section: "risk" });
  }
  for (const key of KID_KEYS.filter((k) => input.kids.includes(k))) {
    const text = doc.kids[key] ?? "";
    const name = nameIn(text, input.childNames);
    if (name) out.push({ text: `Take the child's name out of "${KID_LINES[key].area.toLowerCase()}".`, section: "risk" });
    else if (wordCount(text) < 5) out.push({ text: `Explain what you do for the ${KID_LINES[key].area.toLowerCase()}.`, section: "risk" });
  }
  return out;
}

/** The same content whatever the order of the keys (the database keeps jsonb in its own order). */
export function sameDoc(a: unknown, b: unknown): boolean {
  const flat = (v: unknown): unknown =>
    Array.isArray(v)
      ? v.map(flat)
      : typeof v === "object" && v !== null
        ? Object.fromEntries(Object.entries(v as Record<string, unknown>).sort(([x], [y]) => x.localeCompare(y)).map(([k, x]) => [k, flat(x)]))
        : v;
  return JSON.stringify(flat(a) ?? null) === JSON.stringify(flat(b) ?? null);
}

export type Personalisation = {
  percent: number;
  data: { label: string; done: boolean; section: SectionKey }[];
  lines: { mine: number; total: number };
};

/**
 * How much of an assessment is the educator's own (Irene, 23/12/2026: half data, half lines). null for one started empty:
 * there is no template to compare with.
 */
export function personalisation(type: TypeKey, templateKey: string | null, doc: RaDoc, kids: KidKey[], childNames: string[]): Personalisation | null {
  if (!templateKey) return null;
  const changed = (keys: string[]) => keys.some((k) => !sameDoc(doc.answers[k], doc.seed[k]));
  const data: Personalisation["data"] = [];
  const map = mapName(type);
  if (map) data.push({ label: map, done: doc.files.map.length > 0, section: isExcursion(type) || type === "transport" ? "route" : "details" });
  data.push({ label: "Photos", done: doc.files.photos.length > 0, section: "details" });
  const detailKeys = Object.keys({ ...doc.answers, ...doc.seed }).filter(
    (k) => !["educator_name", "educator_address", "zones", "headcounts", "steps", "means"].includes(k),
  );
  data.push({ label: "Your details", done: changed(detailKeys) || doc.stops.some((s) => s.arrive || s.leave) || Boolean(doc.ends.out), section: "details" });
  if (isExcursion(type)) data.push({ label: "Supervision at this place", done: changed(["zones", "headcounts", "steps"]), section: "supervision" });

  const own = doc.rows.filter((r) => !r.required);
  const mine = own.filter(isMine).length + kids.filter((k) => kidDone(doc.kids[k], childNames)).length;
  const total = own.length + kids.length;
  const half = (part: number, all: number) => (all ? (part / all) * 50 : 50);
  return {
    percent: Math.round(half(data.filter((d) => d.done).length, data.length) + half(mine, total)),
    data,
    lines: { mine, total },
  };
}

export type RaTone = "bad" | "warn" | "acc" | "ok" | "grey";
export const RA_WORDS = { bad: "Action needed", warn: "Renewal soon", acc: "In progress", ok: "All good", grey: "Finished" } as const;
export type RaState = { word: string; note: string; tone: RaTone };

/**
 * The state of an assessment, with the four words of the app (Irene, 23/12/2026). `signAs`: the signature the person
 * looking could give (null = none).
 */
export function stateOf(
  a: { status: RaStatus; type: TypeKey; expiresOn: string | null; signed: SignRole[] },
  today: string,
  signAs: SignRole | null,
): RaState {
  if (a.status === "archived") return { word: "Archived", note: "", tone: "grey" };
  const oneDate = raType(a.type)?.reviewMonths === 0;
  const left = a.expiresOn ? daysBetween(today, a.expiresOn) : null;
  if (oneDate && left !== null && left < 0) return { word: RA_WORDS.grey, note: "The day has passed", tone: "grey" };
  if (a.status === "active") {
    if (left !== null && left < 0) return { word: RA_WORDS.bad, note: "Expired", tone: "bad" };
    if (!oneDate && left !== null && left <= RENEWAL_DAYS) {
      return { word: RA_WORDS.warn, note: left === 0 ? "Expires today" : `Expires in ${left} ${left === 1 ? "day" : "days"}`, tone: "warn" };
    }
    return { word: RA_WORDS.ok, note: "Signed", tone: "ok" };
  }
  if (left !== null && left < 0) return { word: RA_WORDS.bad, note: "Expired before it was signed", tone: "bad" };
  if (a.signed.length === 0) return { word: RA_WORDS.acc, note: "Draft", tone: "acc" };
  const missing: SignRole = a.signed.includes("educator") ? "coordinator" : "educator";
  if (signAs === missing) return { word: RA_WORDS.bad, note: "Your signature is missing", tone: "bad" };
  return { word: RA_WORDS.acc, note: `Waiting for the ${missing}`, tone: "acc" };
}

export const TONE_ORDER: Record<RaTone, number> = { bad: 0, warn: 1, acc: 2, ok: 3, grey: 4 };
