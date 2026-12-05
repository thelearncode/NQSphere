/** The time zones of Australia a service can be in. Dates and "today" of a service are counted in its zone. */
export const AU_TIME_ZONES = [
  { value: "Australia/Perth", label: "Perth (WA)" },
  { value: "Australia/Darwin", label: "Darwin (NT)" },
  { value: "Australia/Adelaide", label: "Adelaide (SA)" },
  { value: "Australia/Brisbane", label: "Brisbane (QLD)" },
  { value: "Australia/Sydney", label: "Sydney (NSW, ACT)" },
  { value: "Australia/Melbourne", label: "Melbourne (VIC)" },
  { value: "Australia/Hobart", label: "Hobart (TAS)" },
] as const;

export const isAuTimeZone = (zone: string) => AU_TIME_ZONES.some((z) => z.value === zone);

/** Today (YYYY-MM-DD) in a time zone. */
export function todayIn(timeZone: string, now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}
