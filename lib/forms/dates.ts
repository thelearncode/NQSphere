import type { AnswerValue, Expiry, FieldDef, FieldOption } from "@/lib/forms/types";

// Dates of the forms engine that mean something: an expiry ("Does it expire?", docs/base-transport.md point 4) and an
// age ("Show only if … is 18 or older", docs/base-other-adults.md). Irene, 05/12/2026: "Sí, construye". Pure: the same
// in the sheet, the list, the paper, To do and the server. Dates are YYYY-MM-DD, counted as days (no time zone).

/** Days before an expiry that it starts to warn (orange), as in Documents. Fixed, the same for every master. */
export const WARN_DAYS = 30;

/** The age from which the questions for adults show (a WWC; Reg 163). */
export const ADULT_AGE = 18;

/** What a "Show only if" on a date can ask: the age it gives today. */
export const AGE_CONDITIONS: FieldOption[] = [
  { key: "18_or_older", label: "18 or older" },
  { key: "under_18", label: "under 18" },
];

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

const parts = (d: string) => {
  const m = DATE.exec(d);
  return m ? { y: Number(m[1]), m: Number(m[2]), d: Number(m[3]) } : null;
};
const iso = (y: number, m: number, d: number) =>
  `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
const daysIn = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();
const dayNumber = (d: string) => {
  const p = parts(d);
  return p ? Date.UTC(p.y, p.m - 1, p.d) / 86400000 : NaN;
};

/** Today on this computer (the sheet). The server passes the person's today (lib/time-zones.ts, todayIn). */
export function localToday(): string {
  const n = new Date();
  return iso(n.getFullYear(), n.getMonth() + 1, n.getDate());
}

/** A date plus some months; the 31st becomes the last day of a shorter month (29/02 + 1 year = 28/02). */
export function addMonths(date: string, months: number): string | null {
  const p = parts(date);
  if (!p) return null;
  const total = p.y * 12 + (p.m - 1) + months;
  const y = Math.floor(total / 12);
  const m = (total % 12) + 1;
  return iso(y, m, Math.min(p.d, daysIn(y, m)));
}

/** Days from one date to another (negative = before). */
export const daysBetween = (from: string, to: string) => Math.round(dayNumber(to) - dayNumber(from));

/** Age in whole years on a day. null if the date is not valid. */
export function ageOn(birth: string, today: string): number | null {
  const b = parts(birth);
  const t = parts(today);
  if (!b || !t) return null;
  return t.y - b.y - (t.m < b.m || (t.m === b.m && t.d < b.d) ? 1 : 0);
}

/** The day someone born on this date turns this age. */
export const birthdayAt = (birth: string, age: number) => addMonths(birth, age * 12);

/** Is a "Show only if" on a date met? Empty date: not met (the questions for adults wait for the date of birth). */
export function ageConditionMet(value: AnswerValue | undefined, equals: string, today: string): boolean {
  if (typeof value !== "string") return false;
  const age = ageOn(value, today);
  if (age === null) return false;
  return equals === "18_or_older" ? age >= ADULT_AGE : equals === "under_18" ? age < ADULT_AGE : false;
}

/** The answers a "Show only if" can ask of a question. */
export function conditionAnswers(target: FieldDef): FieldOption[] {
  if (target.type === "yes_no") return [{ key: "yes", label: "Yes" }, { key: "no", label: "No" }];
  if (target.type === "date") return AGE_CONDITIONS;
  return target.options ?? [];
}

/** "12 months", "10 years". */
export function expiryAfterText(e: Expiry): string {
  if (!e.after) return "";
  const { n, unit } = e.after;
  return `${n} ${n === 1 ? unit.slice(0, -1) : unit}`;
}

/** When the answer of a date question expires (YYYY-MM-DD), or null: it does not expire, or it has no answer. */
export function expiryOf(field: FieldDef, value: AnswerValue | undefined): string | null {
  if (field.type !== "date" || !field.expires || typeof value !== "string" || !parts(value)) return null;
  const after = field.expires.after;
  if (!after) return value;
  return addMonths(value, after.unit === "years" ? after.n * 12 : after.n);
}

export type ExpiryState = { state: "ok" | "soon" | "expired"; days: number };

/** How an expiry stands today: ok, soon (orange, WARN_DAYS before; today counts as soon) or expired (red). */
export function expiryState(expiry: string, today: string): ExpiryState {
  const days = daysBetween(today, expiry);
  return { state: days < 0 ? "expired" : days <= WARN_DAYS ? "soon" : "ok", days };
}

/** "in 25 days", "today", "expired 3 days ago" (on screen, next to the date). */
export function expiryText(s: ExpiryState): string {
  if (s.state === "expired") return s.days === -1 ? "expired yesterday" : `expired ${-s.days} days ago`;
  if (s.days === 0) return "expires today";
  if (s.days === 1) return "expires tomorrow";
  return `in ${s.days} days`;
}
