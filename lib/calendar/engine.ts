import "server-only";
import { cache } from "react";
import { CALENDAR_SOURCES } from "@/lib/calendar/sources";
import type { CalendarEntry, CalendarList } from "@/lib/calendar/types";
import { runMenuSources } from "@/lib/menu/sources";

/**
 * The calendar of the person who is logged in: the dates of every menu she can open, calculated now (never stored,
 * docs/base-calendario.md). Once per request (React cache): the Calendar page and Coming up share it. Sorted by date,
 * then time (all day first), then title.
 */
export const getMyCalendar = cache(async (): Promise<CalendarList> => {
  const { parts, failed } = await runMenuSources(CALENDAR_SOURCES, "Calendar");
  const entries: CalendarEntry[] = parts.flatMap(({ entry, items }) =>
    items.map((item) => ({ ...item, entryLabel: item.from ?? entry.label, entryIcon: entry.icon })),
  );
  entries.sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      (a.appointment?.startTime ?? "").localeCompare(b.appointment?.startTime ?? "") ||
      a.title.localeCompare(b.title),
  );
  return { entries, failed };
});
