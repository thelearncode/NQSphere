"use server";

import { refresh } from "next/cache";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth, timeZoneOf } from "@/lib/auth/current-user";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { createClient } from "@/lib/supabase/server";
import { todayIn } from "@/lib/time-zones";
import { isIsoDay } from "@/lib/calendar/days";
import { readAppointmentRows } from "@/lib/calendar/sources/appointments";
import { addDays } from "@/lib/calendar/days";
import { UUID } from "@/lib/growth/types";
import { coordinatorOf, denied } from "@/lib/growth/writable";

// Check-ins of a Growth Plan (docs/base-growth-plan.md, point 4): the coordinator makes the appointment in Calendar (with the
// educator invited), and after it marks it as held; both then write the notes in the plan. The check-in only points to the
// appointment: its day, time, place and the answer of the educator live in Calendar. The database checks who may (RLS).

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Day, times and place of a check-in. */
export type CheckInWhen = { date: string; start: string; end: string; place: string };

/** The same checks to plan a check-in and to move it. */
function checkWhen(input: CheckInWhen): { error: string } | CheckInWhen {
  if (!isIsoDay(input.date)) return { error: "Choose the day." };
  const start = String(input.start ?? "").trim();
  const end = String(input.end ?? "").trim();
  if ((start === "") !== (end === "")) return { error: "Write both times, or none for all day." };
  if (start && (!TIME.test(start) || !TIME.test(end))) return { error: "The times are not right." };
  if (start && end <= start) return { error: "It has to end after it starts." };
  const place = String(input.place ?? "")
    .trim()
    .slice(0, 200);
  return { date: input.date, start, end, place };
}

/** Makes the appointment in Calendar (the educator is invited, with a reminder the day before) and the check-in that points to it. */
export async function scheduleCheckIn(planId: string, input: CheckInWhen): Promise<ActionResult> {
  const w = await coordinatorOf(planId);
  if ("error" in w) return fail(w.error);
  if (!hasAuth(w.me, AUTH.CALENDAR_CREATE))
    return fail("You need to be able to make appointments in Calendar. Ask your Service Admin.");
  const when = checkWhen(input);
  if ("error" in when) return fail(when.error);
  const { date, start, end, place } = when;

  const supabase = await createClient();
  const { data: plan } = await supabase
    .from("growth_plans")
    .select("educator:app_users!growth_plans_educator_id_fkey(full_name)")
    .eq("id", planId)
    .maybeSingle();
  const educator =
    (plan as unknown as { educator: { full_name: string } | null } | null)?.educator?.full_name ?? "educator";

  const { data: appointmentId, error } = await supabase.rpc("appointment_save", {
    p_id: null,
    p_title: `Growth Plan check-in: ${educator}`.slice(0, 120),
    p_kind: "meeting",
    p_date: date,
    p_start: start || null,
    p_end: end || null,
    p_place: place || null,
    p_note: null,
    p_remind: "day",
    p_guests: [w.educatorId],
  });
  if (error || typeof appointmentId !== "string") {
    return fail(
      /^[A-Z][^\n]{3,120}\.$/.test(error?.message ?? "")
        ? error!.message
        : "The appointment could not be made in Calendar.",
    );
  }
  const { error: insertError } = await supabase.from("growth_checkins").insert({
    service_id: w.serviceId,
    plan_id: planId,
    appointment_id: appointmentId,
    created_by: w.me.id,
  });
  if (insertError) {
    // Never leave an appointment in Calendar that the plan does not know.
    await supabase.rpc("appointment_delete", { p_id: appointmentId });
    return fail(denied(insertError.code, `Could not save the check-in: ${insertError.message}`));
  }
  refresh();
  return ok(`Check-in planned. ${educator} has it in their calendar.`);
}

/**
 * Moves a planned check-in (Irene, 07/12/2026: "¿y si quiero cambiar la fecha?"): changes its appointment in Calendar and keeps
 * the rest (title, note, reminder, who is invited). Only who made the appointment can. If the day or the times change, Calendar
 * asks the educator to answer again.
 */
export async function rescheduleCheckIn(checkInId: string, input: CheckInWhen): Promise<ActionResult> {
  if (!UUID.test(checkInId)) return fail("Check-in not found.");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("growth_checkins")
    .select("plan_id, appointment_id, held_on")
    .eq("id", checkInId)
    .maybeSingle();
  if (error || !data) return fail("Check-in not found.");
  if (data.held_on) return fail("A check-in that happened keeps its day.");
  const w = await coordinatorOf(data.plan_id as string);
  if ("error" in w) return fail(w.error);
  if (!hasAuth(w.me, AUTH.CALENDAR_CREATE))
    return fail("You need to be able to make appointments in Calendar. Ask your Service Admin.");
  const when = checkWhen(input);
  if ("error" in when) return fail(when.error);

  const today = todayIn(timeZoneOf(w.me));
  const rows = await readAppointmentRows(supabase, addDays(today, -400), addDays(today, 550));
  const a = rows.find((r) => r.id === data.appointment_id);
  if (!a || !a.mine) return fail("Only the person who planned this check-in can change its day.");
  const { error: saveError } = await supabase.rpc("appointment_save", {
    p_id: a.id,
    p_title: a.title,
    p_kind: a.kind,
    p_date: when.date,
    p_start: when.start || null,
    p_end: when.end || null,
    p_place: when.place || null,
    p_note: a.note,
    // An all day appointment can't be reminded an hour before.
    p_remind: !when.start && a.remind === "hour" ? "day" : a.remind,
    p_guests: (a.guests ?? []).map((g) => g.id),
  });
  if (saveError) {
    return fail(
      /^[A-Z][^\n]{3,120}\.$/.test(saveError.message) ? saveError.message : "The check-in could not be moved.",
    );
  }
  refresh();
  return ok("Check-in moved.");
}

/** A check-in that already happened, with no appointment (a talk in the corridor, or before it was in the app). */
export async function logCheckIn(planId: string, heldOn: string): Promise<ActionResult> {
  const w = await coordinatorOf(planId);
  if ("error" in w) return fail(w.error);
  if (!isIsoDay(heldOn)) return fail("Choose the day it was held.");
  if (heldOn > todayIn(timeZoneOf(w.me))) return fail("That day has not come yet.");
  const supabase = await createClient();
  const { data: plan } = await supabase.from("growth_plans").select("started_on").eq("id", planId).maybeSingle();
  if (plan && heldOn < (plan.started_on as string)) return fail("That is before the plan started.");
  const { error } = await supabase.from("growth_checkins").insert({
    service_id: w.serviceId,
    plan_id: planId,
    held_on: heldOn,
    created_by: w.me.id,
  });
  if (error) return fail(denied(error.code, `Could not save the check-in: ${error.message}`));
  refresh();
  return ok("Check-in saved. Write what you talked about in its notes.");
}

/** The coordinator says it happened. Only once its day has come; the day kept is the day of the appointment. */
export async function markCheckInHeld(checkInId: string): Promise<ActionResult> {
  if (!UUID.test(checkInId)) return fail("Check-in not found.");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("growth_checkins")
    .select("plan_id, appointment_id, held_on")
    .eq("id", checkInId)
    .maybeSingle();
  if (error || !data) return fail("Check-in not found.");
  if (data.held_on) return fail("It is already marked as held.");
  const w = await coordinatorOf(data.plan_id as string);
  if ("error" in w) return fail(w.error);
  const today = todayIn(timeZoneOf(w.me));
  let day = today;
  if (data.appointment_id) {
    const rows = await readAppointmentRows(supabase, addDays(today, -400), addDays(today, 400));
    const a = rows.find((r) => r.id === data.appointment_id);
    if (a) {
      if (a.starts_on > today) return fail("Its day has not come yet.");
      day = a.starts_on;
    }
  }
  const { error: updateError } = await supabase
    .from("growth_checkins")
    .update({ held_on: day })
    .eq("id", checkInId)
    .is("held_on", null);
  if (updateError) return fail(denied(updateError.code, `Could not save the check-in: ${updateError.message}`));
  refresh();
  return ok("Check-in marked as held. Both of you can write its notes now.");
}

/** Takes a planned check-in away (and its appointment, from the calendar of everybody). One that happened stays. */
export async function cancelCheckIn(checkInId: string): Promise<ActionResult> {
  if (!UUID.test(checkInId)) return fail("Check-in not found.");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("growth_checkins")
    .select("plan_id, appointment_id, held_on")
    .eq("id", checkInId)
    .maybeSingle();
  if (error || !data) return fail("Check-in not found.");
  if (data.held_on) return fail("A check-in that happened stays in the plan.");
  const w = await coordinatorOf(data.plan_id as string);
  if ("error" in w) return fail(w.error);
  // The appointment goes first (the database removes the check-in with it); if it is not hers or is gone, the row goes alone.
  if (data.appointment_id) await supabase.rpc("appointment_delete", { p_id: data.appointment_id });
  const { error: deleteError } = await supabase
    .from("growth_checkins")
    .delete()
    .eq("id", checkInId)
    .is("held_on", null);
  if (deleteError) return fail(denied(deleteError.code, `Could not cancel the check-in: ${deleteError.message}`));
  refresh();
  return ok("Check-in cancelled.");
}
