import "server-only";
import { addDays } from "@/lib/calendar/days";
import { readAppointmentRows } from "@/lib/calendar/sources/appointments";
import { formatDate } from "@/lib/date-format";
import type { TodoProvider } from "@/lib/todo/provider";
import type { TodoItem } from "@/lib/todo/types";

// To do of the Calendar (docs/base-calendario.md, part 2):
//   - An invitation she has not answered (orange; red when it is today or tomorrow).
//   - The reminder of an appointment of hers or one she accepted, from the moment she chose until it starts.
// Calculated now, never stored (Irene, 04/12/2026).

const MINUTES_IN_A_DAY = 1440;

/** Minutes since midnight now, in the service's time zone. */
function nowMinutes(timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-AU", { timeZone, hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(new Date());
  const part = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  return part("hour") * 60 + part("minute");
}

const daysBetween = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);

export const appointmentsTodo: TodoProvider = {
  key: "appointments",
  entryKey: "calendar",
  // Her calendar is hers: invitations and reminders of her appointments are not shown to her coordinator (Claude 21/12/2026, Opción).
  forPerson: { how: "private" },
  async load({ user, supabase, today, timeZone }) {
    // From today to the end of next year is more than enough: a reminder is at most a day before.
    const rows = await readAppointmentRows(supabase, today, addDays(today, 400));
    const now = nowMinutes(timeZone);
    const day = (d: string) => formatDate(d, user.profile.dateFormat, timeZone);
    const items: TodoItem[] = [];

    for (const r of rows) {
      if (r.starts_on === today && r.start_time && Number(r.start_time.slice(0, 2)) * 60 + Number(r.start_time.slice(3, 5)) <= now) continue;
      const when = `${day(r.starts_on)}${r.start_time ? `, ${r.start_time.slice(0, 5)}` : ""}`;
      const soon = daysBetween(today, r.starts_on) <= 1;

      if (!r.mine && r.my_answer === "waiting") {
        items.push({
          id: `appointments:invitation:${r.id}`,
          urgency: soon ? "red" : "orange",
          title: `Answer the invitation: ${r.title}`,
          detail: `${r.organiser_name ?? "Someone"} · ${when}`,
          action: "Answer",
          href: `/calendar?date=${r.starts_on}`,
          // Someone is waiting for the answer now, whatever day the appointment is: it sorts as of today, not as of the day of
          // the appointment (Irene, 07/12/2026: the invitation to a check-in was far down the list and Home shows only five).
          due: today,
        });
        continue;
      }

      // Her own, or accepted: the reminder.
      if (r.remind === "none" || (!r.mine && r.my_answer !== "accepted")) continue;
      const startMinutes = r.start_time ? Number(r.start_time.slice(0, 2)) * 60 + Number(r.start_time.slice(3, 5)) : 0;
      const until = daysBetween(today, r.starts_on) * MINUTES_IN_A_DAY + startMinutes - now;
      const window = r.remind === "hour" ? 60 : MINUTES_IN_A_DAY;
      if (until <= 0 || until > window) continue;
      items.push({
        id: `appointments:reminder:${r.id}`,
        urgency: "orange",
        title: `Coming up: ${r.title}`,
        detail: when,
        action: "Open",
        href: `/calendar?date=${r.starts_on}`,
        due: r.starts_on,
      });
    }
    return items;
  },
};
