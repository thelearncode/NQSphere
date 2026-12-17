import { addDays, mondayOf, weekdayOf } from "@/lib/calendar/days";
import { DAY_SECTION, WEEK_SECTION } from "@/lib/forms/kinds";
import { answerText, isEmpty } from "@/lib/forms/answers";
import type { Answers, FieldDef, FormContent } from "@/lib/forms/types";

// Weekly Menu (Care; docs/base-weekly-menu.md, "NQSphere (10/12/2026)"; Irene: "codifica"). Pure: no database, no React.
// The server, the screen and To do share it.
//
// One menu per educator and week (a week is its MONDAY, YYYY-MM-DD). Days are numbers, 1 = Monday ... 7 = Sunday.
// What the menu asks comes from the form "weekly_menu" of the service (lib/forms/kinds.ts): the questions of "Each day"
// are the meals (the rows), the questions of "This week" are answered once a week.
//   - The DRAFT is what the educator saves (only she sees it). PUBLISHED is what the parents read.
//   - ONCE THE WEEK HAS STARTED, every change to a menu the parents already had is marked for them, with what was there
//     before, whatever the day (Irene, 13/12/2026: "el padre necesita ver el menu original, y los cambios que se hayan
//     producido durante la semana"). Changes made before the week starts arrive without a mark.

export const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;
export const WEEKDAYS = [1, 2, 3, 4, 5];
/** The keys of "Days of care" in the professional details (The Team) -> day numbers. */
const CARE_DAY_KEYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
export const MEAL_TEXT_MAX = 500;

/** What the educator writes for one week. Cells: day ("1".."7") -> meal key -> text. */
export type MenuDraft = {
  /** The days shown this week (her days of care, plus a Saturday added for one week...). */
  days: number[];
  /** The meals she serves: the rows, in the order of the design. */
  meals: string[];
  /** Days with no care (a public holiday): parents see "No care", nobody is reminded. */
  noCare: number[];
  cells: Record<string, Record<string, string>>;
  /** The answers of "This week". */
  week: Answers;
};

/** A meal changed, with its week already started, after the parents had it. before = what they read just before this
 *  change (null = it has just been added); first = what was there when the week started, only to drop the mark when it
 *  goes back to that. A mark on a meal with no text = it was removed. */
export type Mark = { before: string | null; first: string | null; at: string };

/** What the parents read: the menu, with the names it had when it was published (the history does not change when
 *  the design changes), and the marks of the changes made during the week. */
export type MenuPublished = MenuDraft & {
  labels: Record<string, string>;
  /** "This week" as text, in the order of the design: what the parents read above the days. */
  weekView: { label: string; text: string }[];
  marks: Record<string, Record<string, Mark>>;
};

/** One meal of the design (a question of "Each day"). */
export type MealDef = { key: string; label: string; help?: string; required: boolean; long: boolean };

export const mealsOf = (design: FormContent): MealDef[] =>
  (design.sections.find((s) => s.key === DAY_SECTION)?.fields ?? []).map((f) => ({
    key: f.key,
    label: f.label,
    help: f.help,
    required: Boolean(f.required),
    long: f.type === "long_text",
  }));

/** The design with only "This week" (to draw it and check its answers). */
export function weekContent(design: FormContent): FormContent {
  return { v: 1, sections: design.sections.filter((s) => s.key === WEEK_SECTION) };
}

// ---- Weeks and days

export const dateOfDay = (weekStart: string, day: number) => addDays(weekStart, day - 1);
/** The day number (1..7) of a date. */
export const dayOfDate = (d: string) => weekdayOf(d) + 1;
/** The week asked for (?week=): the Monday of any valid day; else the week of today. */
export const weekFrom = (raw: string | undefined, today: string) =>
  raw && /^\d{4}-\d{2}-\d{2}$/.test(raw) && !Number.isNaN(Date.parse(raw)) ? mondayOf(raw) : mondayOf(today);
/** Has the week (its Monday) begun? From then on, changes are marked. */
export const weekStarted = (weekStart: string, today: string) => weekStart <= today;
/** Today's day number when the week is the current one; null otherwise. */
export const todayDayIn = (weekStart: string, today: string) => (mondayOf(today) === weekStart ? dayOfDate(today) : null);

/** Her days of care from her professional details (The Team, "Days of care"); Monday to Friday when not answered. */
export function careDaysOf(profile: Answers | undefined): number[] {
  const v = profile?.days_of_care;
  const days = Array.isArray(v)
    ? CARE_DAY_KEYS.map((k, i) => ((v as string[]).includes(k) ? i + 1 : 0)).filter(Boolean)
    : [];
  return days.length ? days : WEEKDAYS;
}

// ---- Reading what is stored (never breaks a screen: what is wrong is left out)

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const dayList = (v: unknown) =>
  Array.isArray(v) ? [...new Set(v.filter((d): d is number => Number.isInteger(d) && d >= 1 && d <= 7))].sort() : [];

export function readDraft(raw: unknown): MenuDraft | null {
  if (!isRecord(raw)) return null;
  const cells: MenuDraft["cells"] = {};
  if (isRecord(raw.cells)) {
    for (const [day, row] of Object.entries(raw.cells)) {
      if (!/^[1-7]$/.test(day) || !isRecord(row)) continue;
      const out: Record<string, string> = {};
      for (const [k, t] of Object.entries(row)) if (typeof t === "string" && t.trim()) out[k] = t;
      cells[day] = out;
    }
  }
  return {
    days: dayList(raw.days),
    meals: Array.isArray(raw.meals) ? raw.meals.filter((m): m is string => typeof m === "string") : [],
    noCare: dayList(raw.noCare),
    cells,
    week: isRecord(raw.week) ? (raw.week as Answers) : {},
  };
}

export function readPublished(raw: unknown): MenuPublished | null {
  const d = readDraft(raw);
  if (!d || !isRecord(raw)) return null;
  const labels: Record<string, string> = {};
  if (isRecord(raw.labels)) for (const [k, v] of Object.entries(raw.labels)) if (typeof v === "string") labels[k] = v;
  const weekView = Array.isArray(raw.weekView)
    ? raw.weekView.filter(
        (w): w is { label: string; text: string } => isRecord(w) && typeof w.label === "string" && typeof w.text === "string",
      )
    : [];
  const marks: MenuPublished["marks"] = {};
  if (isRecord(raw.marks)) {
    for (const [day, row] of Object.entries(raw.marks)) {
      if (!isRecord(row)) continue;
      for (const [meal, m] of Object.entries(row)) {
        if (!isRecord(m) || typeof m.at !== "string") continue;
        // `planned`: the name these two had in the marks saved until 13/12/2026.
        const text = (v: unknown) => (typeof v === "string" ? v : null);
        (marks[day] ??= {})[meal] = {
          before: text(m.before ?? m.planned),
          first: text("first" in m ? m.first : m.planned),
          at: m.at,
        };
      }
    }
  }
  return { ...d, labels, weekView, marks };
}

/** A new week: her days of care, the meals of her last week (the required ones always), nothing written. */
export function newDraft(careDays: number[], design: FormContent, lastMeals: string[] | null): MenuDraft {
  const meals = mealsOf(design);
  const keep = new Set(lastMeals && lastMeals.length ? lastMeals : meals.map((m) => m.key));
  return {
    days: careDays,
    meals: meals.filter((m) => keep.has(m.key) || m.required).map((m) => m.key),
    noCare: [],
    cells: {},
    week: {},
  };
}

/** A draft against the design of today: meals the design no longer has are left out, required ones are always rows. */
export function fitDraft(d: MenuDraft, design: FormContent): MenuDraft {
  const meals = mealsOf(design);
  const has = new Set([...d.meals, ...meals.filter((m) => m.required).map((m) => m.key)]);
  return { ...d, meals: meals.filter((m) => has.has(m.key)).map((m) => m.key) };
}

export const cellOf = (m: Pick<MenuDraft, "cells">, day: number, meal: string) => m.cells[String(day)]?.[meal] ?? "";
/** The days the parents are told about: shown and with care. */
export const careDaysIn = (m: Pick<MenuDraft, "days" | "noCare">) => m.days.filter((d) => !m.noCare.includes(d));

/** Does the menu offer anything on a day? (what To do looks at for today). */
export const hasMealOn = (m: MenuDraft, day: number) =>
  !m.noCare.includes(day) && m.days.includes(day) && Object.values(m.cells[String(day)] ?? {}).some((t) => t.trim());

/** Is today's menu due? A day of care with nothing PUBLISHED for it: a saved draft does not count, "No care" asks
 *  nothing (To do and the window when she comes in). */
export function missingToday(draft: MenuDraft | null, published: MenuPublished | null, careDays: number[], day: number) {
  const plan = published ?? draft;
  const care = plan ? plan.days.includes(day) : careDays.includes(day);
  const noCare = Boolean(published?.noCare.includes(day) || draft?.noCare.includes(day));
  return care && !noCare && !(published && hasMealOn(published, day));
}

/** How many meals are written (the list of the coordinator). */
export const mealCount = (m: MenuDraft) =>
  careDaysIn(m).reduce((n, d) => n + m.meals.filter((k) => cellOf(m, d, k).trim()).length, 0);

// ---- Checking what the browser sends (never trusted)

export type DraftCheck = { ok: true; draft: MenuDraft } | { ok: false; error: string };

/**
 * A draft to save. Only what the design has; texts of 1 to MEAL_TEXT_MAX characters. The answers of "This week" are
 * checked by the caller with the forms engine (checkAnswers).
 */
export function checkDraft(raw: unknown, design: FormContent): DraftCheck {
  if (!isRecord(raw)) return { ok: false, error: "Invalid request." };
  const meals = mealsOf(design);
  const byKey = new Map(meals.map((m) => [m.key, m]));
  const days = dayList(raw.days);
  if (days.length === 0) return { ok: false, error: "The menu needs at least one day." };
  const mealKeys = Array.isArray(raw.meals) ? raw.meals.filter((m): m is string => typeof m === "string") : [];
  const unknown = mealKeys.find((k) => !byKey.has(k));
  if (unknown) return { ok: false, error: "A meal of this menu is no longer in your service's form. Reload the page." };
  const rows = meals.filter((m) => mealKeys.includes(m.key) || m.required).map((m) => m.key);
  const noCare = dayList(raw.noCare).filter((d) => days.includes(d));
  const cells: MenuDraft["cells"] = {};
  const cellsIn = isRecord(raw.cells) ? raw.cells : {};
  for (const day of days) {
    const row = cellsIn[String(day)];
    if (!isRecord(row)) continue;
    for (const key of rows) {
      const t = row[key];
      if (t === undefined || t === null) continue;
      if (typeof t !== "string") return { ok: false, error: "Invalid request." };
      const clean = t.trim();
      if (!clean) continue;
      if (clean.length > MEAL_TEXT_MAX) {
        return { ok: false, error: `${DAY_NAMES[day - 1]}, ${byKey.get(key)?.label}: up to ${MEAL_TEXT_MAX} characters.` };
      }
      (cells[String(day)] ??= {})[key] = clean;
    }
  }
  return { ok: true, draft: { days, meals: rows, noCare, cells, week: isRecord(raw.week) ? (raw.week as Answers) : {} } };
}

/** What publishing needs besides a valid draft: something written, and the required meals on every day of care. */
export function publishProblem(d: MenuDraft, design: FormContent): string | null {
  if (mealCount(d) === 0) return "Write at least one meal before publishing.";
  for (const m of mealsOf(design).filter((x) => x.required)) {
    const missing = careDaysIn(d).filter((day) => !cellOf(d, day, m.key).trim());
    if (missing.length) {
      const names = missing.map((x) => DAY_NAMES[x - 1]).join(", ");
      return `Write ${m.label} for ${names} (your service asks for it every day), or mark the day as No care.`;
    }
  }
  return null;
}

// ---- Publishing

/** The answers of "This week" as text, for the parents (in the order of the design; empty ones left out). */
export function weekViewOf(design: FormContent, answers: Answers): { label: string; text: string }[] {
  const fields: FieldDef[] = weekContent(design).sections.flatMap((s) => s.fields).filter((f) => f.type !== "info");
  return fields
    .filter((f) => !isEmpty(answers[f.key]))
    .map((f) => ({ label: f.label, text: answerText(f, answers[f.key]) }))
    .filter((w) => w.text);
}

/**
 * What the parents will read after publishing `draft`, given what they read before (`before`, null = never published).
 * `started`: the week has begun (weekStarted). `now`: the moment (it marks the changes).
 *   - The first publication of a week marks nothing: it is the original. Before the week starts, nothing is marked.
 *   - Once it has started, a meal that differs from what the parents had is marked with the LAST text they read
 *     (Irene, 13/12/2026: "deberia poner lo ultimo publicado que habia"). If it goes back to what was there when the
 *     week started, the mark goes away. A day turned into No care marks what was offered.
 *   - A meal that did not change keeps its mark, so publishing again later does not erase what happened.
 */
export function planPublish(
  before: MenuPublished | null,
  draft: MenuDraft,
  design: FormContent,
  started: boolean,
  now: string,
): MenuPublished {
  const careDays = careDaysIn(draft);
  // What the parents get: only the days with care.
  const cells: MenuDraft["cells"] = {};
  for (const day of careDays) {
    for (const key of draft.meals) {
      const t = cellOf(draft, day, key).trim();
      if (t) (cells[String(day)] ??= {})[key] = t;
    }
  }
  const marks: MenuPublished["marks"] = {};
  if (before) {
    const keys = new Set<string>();
    const add = (day: string, meal: string) => keys.add(`${day}:${meal}`);
    for (const [day, row] of Object.entries(cells)) for (const meal of Object.keys(row)) add(day, meal);
    for (const [day, row] of Object.entries(before.cells)) for (const meal of Object.keys(row)) add(day, meal);
    for (const [day, row] of Object.entries(before.marks)) for (const meal of Object.keys(row)) add(day, meal);
    for (const k of keys) {
      const [day, meal] = k.split(":");
      const cur = cells[day]?.[meal] ?? null;
      const prev = before.cells[day]?.[meal] ?? null;
      const mark = before.marks[day]?.[meal];
      let next: Mark | undefined;
      if (prev === cur) next = mark;
      else if (started) {
        const first = mark ? mark.first : prev;
        if (cur === null || cur !== first) next = { before: prev ?? mark?.before ?? null, first, at: now };
      }
      if (next) (marks[day] ??= {})[meal] = next;
    }
  }
  const labels: Record<string, string> = {};
  for (const m of mealsOf(design)) if (draft.meals.includes(m.key)) labels[m.key] = m.label;
  for (const row of Object.values(marks)) for (const meal of Object.keys(row)) labels[meal] ??= before?.labels[meal] ?? meal;
  return { ...draft, cells, labels, weekView: weekViewOf(design, draft.week), marks };
}

/** The days whose meals publishing `draft` would mark (for the window "Change this week's menu?"). */
export function daysToMark(before: MenuPublished | null, draft: MenuDraft, started: boolean): number[] {
  if (!before || !started) return [];
  const care = careDaysIn(draft);
  return [1, 2, 3, 4, 5, 6, 7].filter((day) => {
    const had = before.cells[String(day)] ?? {};
    return [...new Set([...draft.meals, ...Object.keys(had)])].some(
      (k) => (care.includes(day) && draft.meals.includes(k) ? cellOf(draft, day, k).trim() : "") !== (had[k] ?? ""),
    );
  });
}

// ---- What changed since the last publication (the yellow boxes, "N changes not published")

export type DraftDiff = { cells: Set<string>; count: number };

export function diffOf(draft: MenuDraft, published: MenuPublished | null): DraftDiff {
  const cells = new Set<string>();
  if (!published) return { cells, count: 0 };
  for (const day of draft.days) {
    if (draft.noCare.includes(day)) continue;
    for (const key of draft.meals) {
      if (cellOf(draft, day, key).trim() !== cellOf(published, day, key)) cells.add(`${day}:${key}`);
    }
  }
  let count = cells.size;
  const sameDays = (a: number[], b: number[]) => a.length === b.length && a.every((x) => b.includes(x));
  if (!sameDays(careDaysIn(draft), careDaysIn(published))) count++;
  if (JSON.stringify(draft.week) !== JSON.stringify(published.week)) count++;
  // A meal removed from the rows that the parents still read.
  for (const [day, row] of Object.entries(published.cells)) {
    for (const meal of Object.keys(row)) if (!draft.meals.includes(meal) && careDaysIn(draft).includes(Number(day))) count++;
  }
  return { cells, count };
}
