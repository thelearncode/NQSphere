"use server";

import { refresh } from "next/cache";
import { AUTH } from "@/lib/auth/codes";
import { getCurrentUser, hasAuth } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { isIsoDay } from "@/lib/calendar/days";
import { isAppointmentKind, isReminder, NOTE_MAX, PLACE_MAX, TITLE_MAX, type Answer } from "@/lib/calendar/types";

// Changing the appointments (docs/base-calendario.md, part 2). The database decides who can do what (functions
// public.appointment_*, SQL of 06/12/2026): these checks only give a clear message first.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** The database says why in its own words ("You cannot invite one of those people."); anything else stays generic. */
const why = (message: string, fallback: string) => (/^[A-Z][^\n]{3,120}\.$/.test(message) ? message : fallback);

export type AppointmentInput = {
  /** Empty to make a new one. */
  id?: string;
  title: string;
  kind: string;
  /** YYYY-MM-DD. */
  date: string;
  /** "HH:MM"; both empty = all day. */
  start: string;
  end: string;
  place: string;
  note: string;
  remind: string;
  guests: string[];
};

export async function saveAppointment(input: AppointmentInput): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user?.service || !hasAuth(user, AUTH.CALENDAR_CREATE)) return fail("You cannot make appointments.");
  const id = input.id ? String(input.id) : null;
  if (id !== null && !UUID.test(id)) return fail("Not allowed.");

  const title = String(input.title ?? "").trim().replace(/\s+/g, " ");
  if (!title) return fail("Write what it is.");
  if (title.length > TITLE_MAX) return fail(`The title can have at most ${TITLE_MAX} characters.`);
  if (!isAppointmentKind(input.kind)) return fail("Choose the kind.");
  if (!isIsoDay(input.date)) return fail("Choose the date.");

  const start = String(input.start ?? "").trim();
  const end = String(input.end ?? "").trim();
  if ((start === "") !== (end === "")) return fail("Write both times, or none for all day.");
  if (start && (!TIME.test(start) || !TIME.test(end))) return fail("The times are not right.");
  if (start && end <= start) return fail("It has to end after it starts.");

  if (!isReminder(input.remind)) return fail("Choose the reminder.");
  if (input.remind === "hour" && !start) return fail("An all day appointment can only be reminded the day before.");

  const place = String(input.place ?? "").trim();
  const note = String(input.note ?? "").trim();
  if (place.length > PLACE_MAX) return fail(`The place can have at most ${PLACE_MAX} characters.`);
  if (note.length > NOTE_MAX) return fail(`The note can have at most ${NOTE_MAX} characters.`);
  const guests = Array.isArray(input.guests)
    ? [...new Set(input.guests.filter((g): g is string => typeof g === "string" && UUID.test(g)))].slice(0, 100)
    : [];

  const supabase = await createClient();
  const { error } = await supabase.rpc("appointment_save", {
    p_id: id,
    p_title: title,
    p_kind: input.kind,
    p_date: input.date,
    p_start: start || null,
    p_end: end || null,
    p_place: place || null,
    p_note: note || null,
    p_remind: input.remind,
    p_guests: guests,
  });
  if (error) return fail(why(error.message, "The appointment could not be saved."));
  refresh();
  return ok(id ? "Saved." : guests.length ? "Saved. The people you invited have it in their calendar." : "Saved.");
}

export async function deleteAppointment(id: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user?.service || !hasAuth(user, AUTH.CALENDAR) || !UUID.test(id)) return fail("Not allowed.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("appointment_delete", { p_id: id });
  if (error) return fail(why(error.message, "The appointment could not be deleted."));
  refresh();
  return ok("Deleted.");
}

export async function answerAppointment(id: string, answer: Answer): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user?.service || !hasAuth(user, AUTH.CALENDAR) || !UUID.test(id)) return fail("Not allowed.");
  if (answer !== "accepted" && answer !== "declined") return fail("Not allowed.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("appointment_answer", { p_id: id, p_answer: answer });
  if (error) return fail(why(error.message, "Your answer could not be saved."));
  refresh();
  return ok(answer === "accepted" ? "Accepted." : "Declined. The organiser sees it.");
}
