// Days of the calendar, as YYYY-MM-DD (no time zone: "today" comes from the server, in the service's zone). Weeks start
// on Monday, as in Australia. Pure: the page and Home use it.

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const toDate = (d: string) => new Date(`${d}T00:00:00Z`);
const toIso = (d: Date) => d.toISOString().slice(0, 10);

export const isIsoDay = (d: string | undefined): d is string =>
  typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(toDate(d).getTime());

export function addDays(d: string, n: number): string {
  const x = toDate(d);
  x.setUTCDate(x.getUTCDate() + n);
  return toIso(x);
}

/** The same day of another month (the 31st becomes the last day of a shorter month). */
export function addMonthsTo(d: string, n: number): string {
  const x = toDate(d);
  const day = x.getUTCDate();
  x.setUTCDate(1);
  x.setUTCMonth(x.getUTCMonth() + n);
  const last = new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + 1, 0)).getUTCDate();
  x.setUTCDate(Math.min(day, last));
  return toIso(x);
}

/** 0 = Monday … 6 = Sunday. */
export const weekdayOf = (d: string) => (toDate(d).getUTCDay() + 6) % 7;

export const mondayOf = (d: string) => addDays(d, -weekdayOf(d));

/** The days of a week, Monday to Sunday. */
export const weekOf = (d: string) => Array.from({ length: 7 }, (_, i) => addDays(mondayOf(d), i));

/** The days the month view shows: from the Monday on or before the 1st to the Sunday on or after the last day. */
export function monthGrid(d: string): string[] {
  const first = `${d.slice(0, 7)}-01`;
  const last = addDays(addMonthsTo(first, 1), -1);
  const days: string[] = [];
  for (let x = mondayOf(first); x <= last || weekdayOf(x) !== 0; x = addDays(x, 1)) days.push(x);
  return days;
}

export const dayNumber = (d: string) => Number(d.slice(8, 10));
export const monthShort = (d: string) => MONTHS[Number(d.slice(5, 7)) - 1].slice(0, 3);
export const weekdayShort = (d: string) => WEEKDAYS[weekdayOf(d)].slice(0, 3);

/** "December 2026". */
export const monthTitle = (d: string) => `${MONTHS[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}`;

/** "7 – 13 Dec 2026", "28 Dec 2026 – 3 Jan 2027". */
export function weekTitle(d: string): string {
  const [a, b] = [mondayOf(d), addDays(mondayOf(d), 6)];
  const end = `${dayNumber(b)} ${monthShort(b)} ${b.slice(0, 4)}`;
  if (a.slice(0, 4) !== b.slice(0, 4)) return `${dayNumber(a)} ${monthShort(a)} ${a.slice(0, 4)} – ${end}`;
  if (a.slice(5, 7) !== b.slice(5, 7)) return `${dayNumber(a)} ${monthShort(a)} – ${end}`;
  return `${dayNumber(a)} – ${end}`;
}

/** "Thursday 3 December". */
export const dayTitle = (d: string) => `${WEEKDAYS[weekdayOf(d)]} ${dayNumber(d)} ${MONTHS[Number(d.slice(5, 7)) - 1]}`;
