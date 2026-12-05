// How each person wants to see dates (app_users.date_format, chosen in My profile). The same values are checked in
// SQL (public.update_my_profile): a new one is added in both places.
export const DATE_FORMATS = [
  { value: "dd/mm/yyyy", example: "31/12/2026" },
  { value: "d mmm yyyy", example: "31 Dec 2026" },
  { value: "yyyy-mm-dd", example: "2026-12-31" },
] as const;

export type DateFormat = (typeof DATE_FORMATS)[number]["value"];

export const isDateFormat = (value: string): value is DateFormat => DATE_FORMATS.some((f) => f.value === value);

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** A date (an ISO timestamp, a YYYY-MM-DD or a Date) as the person wants to see it, on the calendar of a time zone. */
export function formatDate(value: string | Date, format: DateFormat, timeZone: string): string {
  const date = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00Z`) : new Date(value);
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const [y, m, d] = [part("year"), part("month"), part("day")];
  if (format === "yyyy-mm-dd") return `${y}-${m}-${d}`;
  if (format === "d mmm yyyy") return `${Number(d)} ${MONTHS[Number(m) - 1]} ${y}`;
  return `${d}/${m}/${y}`;
}

/** A moment (an ISO timestamp) as date and time: "31/12/2026 3:05 pm". */
export function formatDateTime(value: string | Date, format: DateFormat, timeZone: string): string {
  const time = new Intl.DateTimeFormat("en-AU", { timeZone, hour: "numeric", minute: "2-digit", hour12: true })
    .format(new Date(value))
    .replace(/\s/g, " ");
  return `${formatDate(value, format, timeZone)} ${time}`;
}
