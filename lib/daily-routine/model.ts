import { answerText, isEmpty } from "@/lib/forms/answers";
import type { Answers, FieldDef, FormContent } from "@/lib/forms/types";
import { CHECK_EVERY, CHECK_SECTION, MEALS_SECTION, SLEEP_SECTION } from "@/lib/daily-routine/look";

// Daily Routine (Care; docs/base-daily-routine.md, "NQSphere (10/12/2026)"; Irene: "doy por bueno todo. haz la app").
// Pure: no database, no React. The server, the board and the parents' timeline share it.
//
// One screen per day. Each child that is here that day has a DAY row (who had them, the answers of "once a day"
// sections) and ENTRIES: one row per child, section and time (riskcare, Irene 09/11/2026: "cada hora/evento es una fila
// con datos separados"). What a section asks comes from the form "daily_routine" of the service (lib/forms/kinds.ts):
// each section is a button of the board and its questions are asked for each entry. The time is never a question.

export const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
export const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** The answer key of the meal of a Meals entry: a meal of the Weekly Menu ("Each day"), never a question of the design. */
export const MEAL_KEY = "meal";

export type Way = "tick" | "child" | "sleep" | "check" | "day";

/** A section of the board, from the design of the service. */
export type RoutineSection = {
  key: string;
  title: string;
  short: string;
  icon: string;
  colour: string;
  how: Way;
  /** Sleep: minutes between checks. */
  every: number;
  fields: FieldDef[];
};

/** The sections the service uses, in the order of its design (the sleep checks included: they are not a button). */
export function routineSections(design: FormContent): RoutineSection[] {
  return design.sections
    .filter((s) => s.look && !s.look.off)
    .map((s) => ({
      key: s.key,
      title: s.title,
      short: s.look?.short || s.title,
      icon: s.look?.icon ?? "notes",
      colour: s.look?.colour ?? "stone",
      how: (s.look?.how ?? "tick") as Way,
      every: s.look?.every ?? CHECK_EVERY.base,
      fields: s.fields,
    }));
}

/** Every section of the design, also the ones turned off: to read what was written before a section was turned off. */
export const allSections = (design: FormContent): RoutineSection[] =>
  routineSections({ v: 1, sections: design.sections.map((s) => (s.look ? { ...s, look: { ...s.look, off: undefined } } : s)) });

/** The buttons of the board: every section but the questions of the sleep checks. */
export const boardSections = (sections: RoutineSection[]) => sections.filter((s) => s.how !== "check");
export const checkSectionOf = (sections: RoutineSection[]) => sections.find((s) => s.key === CHECK_SECTION) ?? null;
export const isMeals = (s: Pick<RoutineSection, "key">) => s.key === MEALS_SECTION;
export const isSleep = (s: Pick<RoutineSection, "key">) => s.key === SLEEP_SECTION;
/** The question each child answers on their own row ("One row per child"): the first "One choice". */
export const perChildField = (s: RoutineSection) => s.fields.find((f) => f.type === "choice") ?? null;
/** The first written question of a section: the comment each child can have of their own ("One row per child"). */
export const perChildText = (s: RoutineSection) => s.fields.find((f) => f.type === "short_text" || f.type === "long_text") ?? null;
/** The design with one section only: what the engine checks for one entry. */
export const contentOf = (s: Pick<RoutineSection, "key" | "title" | "fields">): FormContent => ({
  v: 1,
  sections: [{ key: s.key, title: s.title, fields: s.fields }],
});

// ---- Rows

/** A sleep check: when, the answers, who did it. */
export type Check = { at: string; answers: Answers; by: string };
/** A change made after the entry was written: when (ISO), who, and what it said before. */
export type Edit = { at: string; by: string; was: string };

export type Entry = {
  id: string;
  childId: string;
  day: string;
  educatorId: string;
  section: string;
  /** HH:MM. */
  at: string;
  /** Sleep: when they woke up; null while asleep. */
  end: string | null;
  answers: Answers;
  checks: Check[];
  edits: Edit[];
};

/** The day of a child: who had them, and the answers of the "once a day" sections (by section key). */
export type DayRow = { childId: string; day: string; educatorId: string; details: Record<string, Answers>; entries: number };

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
export const asAnswers = (v: unknown): Answers => (isRecord(v) ? (v as Answers) : {});
export const hhmm = (t: unknown) => (typeof t === "string" ? t.slice(0, 5) : "");

export function readChecks(v: unknown): Check[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter(isRecord)
    .map((c) => ({ at: hhmm(c.at), answers: asAnswers(c.answers), by: typeof c.by === "string" ? c.by : "" }))
    .filter((c) => TIME_RE.test(c.at))
    .sort((a, b) => a.at.localeCompare(b.at));
}
export function readEdits(v: unknown): Edit[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter(isRecord)
    .map((e) => ({ at: String(e.at ?? ""), by: String(e.by ?? ""), was: String(e.was ?? "") }))
    .filter((e) => e.at);
}
export function readDetails(v: unknown): Record<string, Answers> {
  if (!isRecord(v)) return {};
  return Object.fromEntries(Object.entries(v).filter(([, a]) => isRecord(a)).map(([k, a]) => [k, a as Answers]));
}

/** Newest first (the board, the timeline: Irene, 09/11/2026 "lo más reciente arriba"). */
export const newestFirst = (a: Entry, b: Entry) => b.at.localeCompare(a.at) || b.id.localeCompare(a.id);

// ---- Times

const toMinutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const fromMinutes = (m: number) => {
  const x = ((m % 1440) + 1440) % 1440;
  return `${String(Math.floor(x / 60)).padStart(2, "0")}:${String(x % 60).padStart(2, "0")}`;
};

/** The time now, HH:MM, in a time zone (the clock button). */
export function nowIn(timeZone: string, now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  return `${get("hour") === "24" ? "00" : get("hour")}:${get("minute")}`;
}

/** "1 h 05", "45 min". */
export function durationText(start: string, end: string): string {
  const total = toMinutes(end) - toMinutes(start);
  if (total <= 0) return "";
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h > 0 ? `${h} h ${String(m).padStart(2, "0")}` : `${m} min`;
}

/** While asleep: the last check (or when they fell asleep), when the next one is due, and whether it is late. */
export function checkState(e: Pick<Entry, "at" | "checks">, every: number, now: string) {
  const last = e.checks.at(-1)?.at ?? null;
  const next = fromMinutes(toMinutes(last ?? e.at) + every);
  // Late only within the same day (a board left open after midnight is reloaded anyway).
  return { last, next, due: toMinutes(now) >= toMinutes(next) };
}

// ---- Words

/** The meals of the service (the questions of "Each day" of its Weekly Menu): key -> name. */
export type MealNames = Record<string, string>;

/** What an entry says, without the time: "Lunch · Lots", "Wet", "Water · Amount (ml): 150". */
export function entryText(s: RoutineSection | undefined, e: Pick<Entry, "answers" | "at" | "end" | "checks">, meals: MealNames): string {
  if (!s) return "";
  const parts: string[] = [];
  if (isMeals(s)) {
    const meal = e.answers[MEAL_KEY];
    if (typeof meal === "string") parts.push(meals[meal] ?? meal);
  }
  if (isSleep(s)) {
    parts.push(e.end ? `${e.at} – ${e.end} · ${durationText(e.at, e.end) || "0 min"}` : `Fell asleep ${e.at}`);
    if (e.checks.length) parts.push(`checked ${e.checks.length} time${e.checks.length === 1 ? "" : "s"}, last ${e.checks.at(-1)!.at}`);
  }
  for (const f of s.fields) {
    const v = e.answers[f.key];
    if (f.type === "info" || isEmpty(v)) continue;
    const text = answerText(f, v);
    if (!text) continue;
    parts.push(f.type === "number" || f.type === "yes_no" ? `${f.label}: ${text}` : text);
  }
  return parts.join(" · ");
}

/** The answers of a "once a day" section as text: "Dropped off by: Mum". */
export function detailsText(s: RoutineSection, a: Answers | undefined): string {
  if (!a) return "";
  return s.fields
    .filter((f) => f.type !== "info" && !isEmpty(a[f.key]))
    .map((f) => `${f.label}: ${answerText(f, a[f.key])}`)
    .filter(Boolean)
    .join(" · ");
}

/** The meal proposed: the first meal of the menu not saved yet today (with something planned, if there is a menu). */
export function proposedMeal(mealKeys: string[], planned: Record<string, string>, saved: Set<string>): string | null {
  const open = mealKeys.filter((k) => !saved.has(k));
  return open.find((k) => planned[k]?.trim()) ?? open[0] ?? mealKeys.at(-1) ?? null;
}

/** "Mon, Wed, Thu" from the days of Cared for by. */
export function careDaysText(days: string[]): string {
  const names: Record<string, string> = { mon: "Mon", tue: "Tue", wed: "Wed", thu: "Thu", fri: "Fri", sat: "Sat", sun: "Sun" };
  return days.map((d) => names[d] ?? d).join(", ");
}

/** The key of a day of the week in Cared for by ("mon" ... "sun"), from 0 = Monday. */
export const CARE_DAY_KEYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
