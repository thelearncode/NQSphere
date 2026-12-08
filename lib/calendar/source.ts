import "server-only";
import type { CalendarItem } from "@/lib/calendar/types";
import type { MenuSource } from "@/lib/menu/sources";

/**
 * The dates of one menu entry. A module with dates adds one and lists it in lib/calendar/sources.ts. It only runs for
 * people who can open its entry, and reads with their session (RLS). It gives only the person's own dates.
 */
export type CalendarSource = MenuSource<CalendarItem>;
