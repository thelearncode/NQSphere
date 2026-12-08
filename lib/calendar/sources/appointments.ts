import "server-only";
import { addDays } from "@/lib/calendar/days";
import type { CalendarSource } from "@/lib/calendar/source";
import {
  hhmm,
  isAppointmentKind,
  isReminder,
  type Answer,
  type CalendarItem,
  type Guest,
} from "@/lib/calendar/types";

// The appointments of the calendar (part 2, docs/base-calendario.md): the person's own and the ones she is invited to.
// The database decides who reads what (function public.appointments_mine, SQL of 06/12/2026): this only turns rows into
// what the screen needs. It belongs to the Calendar entry, so it runs for whoever can open the calendar.

/** How far the calendar reads: three months back and a year and a half ahead (the screen moves in the browser). */
export const DAYS_BACK = 92;
export const DAYS_AHEAD = 550;

export type AppointmentRow = {
  id: string;
  kind: string;
  title: string;
  starts_on: string;
  start_time: string | null;
  end_time: string | null;
  place: string | null;
  note: string | null;
  remind: string;
  mine: boolean;
  organiser_name: string | null;
  my_answer: string | null;
  guests: { id: string; name: string; answer: string }[] | null;
};

const isAnswer = (v: unknown): v is Answer => v === "waiting" || v === "accepted" || v === "declined";

/** A row of the database as a thing of the calendar; null if it has an unknown kind (never shown half wrong). */
export function appointmentItem(r: AppointmentRow): CalendarItem | null {
  if (!isAppointmentKind(r.kind)) return null;
  const guests: Guest[] = (r.guests ?? []).map((g) => ({ id: g.id, name: g.name, answer: isAnswer(g.answer) ? g.answer : "waiting" }));
  return {
    id: `appointment:${r.id}`,
    kind: r.kind,
    date: r.starts_on,
    title: r.title,
    action: "Open",
    href: "/calendar",
    appointment: {
      id: r.id,
      kind: r.kind,
      startTime: hhmm(r.start_time),
      endTime: hhmm(r.end_time),
      place: r.place ?? "",
      note: r.note ?? "",
      remind: isReminder(r.remind) ? r.remind : "none",
      mine: r.mine,
      organiser: r.organiser_name ?? "",
      myAnswer: r.mine ? null : isAnswer(r.my_answer) ? r.my_answer : "waiting",
      guests,
    },
  };
}

export async function readAppointmentRows(
  supabase: { rpc: (fn: string, args: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message: string } | null }> },
  from: string,
  to: string,
): Promise<AppointmentRow[]> {
  const { data, error } = await supabase.rpc("appointments_mine", { p_from: from, p_to: to });
  if (error) throw new Error(error.message);
  return (data ?? []) as AppointmentRow[];
}

export const myAppointments: CalendarSource = {
  key: "appointments",
  entryKey: "calendar",
  async load({ supabase, today }) {
    const [rows, links] = await Promise.all([
      readAppointmentRows(supabase, addDays(today, -DAYS_BACK), addDays(today, DAYS_AHEAD)),
      // Which of them are meetings. Without an answer the calendar is shown all the same, as plain appointments.
      supabase.rpc("md_meeting_links"),
    ]);
    type Link = { appointment_id: string; meeting_id: string; shared: boolean; manages: boolean };
    const meetings = new Map(((links.data ?? []) as Link[]).map((l) => [l.appointment_id, l]));
    return rows.flatMap((r) => {
      const item = appointmentItem(r);
      const link = meetings.get(r.id);
      if (item?.appointment && link) item.appointment.meeting = { id: link.meeting_id, shared: link.shared, manages: link.manages };
      return item ? [item] : [];
    });
  },
};
