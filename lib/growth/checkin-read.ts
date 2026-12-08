import "server-only";
import { createClient } from "@/lib/supabase/server";
import { addDays } from "@/lib/calendar/days";
import { DAYS_AHEAD, readAppointmentRows, type AppointmentRow } from "@/lib/calendar/sources/appointments";
import { hhmm } from "@/lib/calendar/types";
import type { CheckIn } from "@/lib/growth/checkins";

// The check-ins of a plan (table growth_checkins + the appointment of Calendar each one points to). The appointment is read
// with the session of the person, through the same function as Calendar (appointments_mine): the coordinator who made it and
// the educator who is invited see it. Whoever else sees the plan (who only reads) sees the check-ins that already happened.

type Row = {
  id: string;
  appointment_id: string | null;
  held_on: string | null;
};

/**
 * `educatorId`: to know what the educator answered. `from`: the day the plan started (nothing is older). `today`: the day of the
 * service.
 */
export async function readCheckIns(
  planId: string,
  educatorId: string,
  from: string,
  today: string,
): Promise<CheckIn[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("growth_checkins")
    .select("id, appointment_id, held_on")
    .eq("plan_id", planId);
  if (error) throw new Error(`Could not read the check-ins: ${error.message}`);
  const rows = (data ?? []) as Row[];
  const appointments = new Map<string, AppointmentRow>();
  if (rows.some((r) => r.appointment_id)) {
    for (const a of await readAppointmentRows(supabase, from, addDays(today, DAYS_AHEAD))) appointments.set(a.id, a);
  }
  const list: CheckIn[] = [];
  for (const r of rows) {
    const a = r.appointment_id ? appointments.get(r.appointment_id) : undefined;
    // A planned one whose appointment we can't see (or that is gone) is not shown.
    if (!r.held_on && !a) continue;
    const answer = a ? (a.mine ? (a.guests ?? []).find((g) => g.id === educatorId)?.answer : a.my_answer) : null;
    list.push({
      id: r.id,
      appointmentId: a ? a.id : null,
      date: r.held_on ?? a!.starts_on,
      startTime: a ? hhmm(a.start_time) : null,
      endTime: a ? hhmm(a.end_time) : null,
      place: a?.place ?? "",
      held: Boolean(r.held_on),
      educatorAnswer: answer === "accepted" || answer === "declined" || answer === "waiting" ? answer : null,
      mine: a?.mine ?? false,
      organiser: a?.organiser_name ?? "",
    });
  }
  return list.sort((a, b) => a.date.localeCompare(b.date) || (a.startTime ?? "").localeCompare(b.startTime ?? ""));
}
