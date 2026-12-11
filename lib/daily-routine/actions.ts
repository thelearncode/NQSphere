"use server";

import { refresh } from "next/cache";
import { AUTH } from "@/lib/auth/codes";
import { getCurrentUser, hasAuth, timeZoneOf, type CurrentUser } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { todayIn } from "@/lib/time-zones";
import { checkAnswers } from "@/lib/forms/answers";
import type { Answers } from "@/lib/forms/types";
import { teamAccess } from "@/lib/team/links";
import { mealsOfService, readDayRow, readEntries, routineDesign } from "@/lib/daily-routine/read";
import {
  allSections,
  checkSectionOf,
  contentOf,
  DAY_RE,
  entryText,
  isMeals,
  isSleep,
  MEAL_KEY,
  nowIn,
  perChildField,
  routineSections,
  TIME_RE,
  UUID_RE,
  type Check,
  type Edit,
  type RoutineSection,
} from "@/lib/daily-routine/model";

// What is done on the board of Daily Routine (docs/base-daily-routine.md, NQSphere 10/12/2026): the educator on her
// board; her coordinator and who manages the team on hers too (the same screen). The database checks it again (RLS:
// public.can_edit_team_member of the educator of the day, and access to the child).

const NAME_MAX = 120;

type Ctx = { me: CurrentUser; serviceId: string; today: string; now: string; byName: string };

async function context(): Promise<Ctx | null> {
  const me = await getCurrentUser();
  if (!me?.service || !hasAuth(me, AUTH.CARE_DAILY_ROUTINE)) return null;
  const tz = timeZoneOf(me);
  return { me, serviceId: me.service.id, today: todayIn(tz), now: nowIn(tz), byName: (me.profile?.fullName ?? "").slice(0, NAME_MAX) };
}

/** May the person write on the board of this educator? Herself, or who edits her records (the database decides). */
async function mayWrite(me: CurrentUser, educatorId: string) {
  return educatorId === me.id || (await teamAccess(educatorId)) === "edit";
}

/** The day and the time of an entry: no day ahead, no time ahead today. */
function whenProblem(c: Ctx, day: string, at: string): string | null {
  if (!DAY_RE.test(day)) return "Invalid day.";
  if (day > c.today) return "That day has not come yet.";
  if (!TIME_RE.test(at)) return "Choose the time.";
  if (day === c.today && at > c.now) return "That time has not come yet.";
  return null;
}

const ids = (v: unknown): string[] => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string" && UUID_RE.test(x)))] : []);

function dbError(what: string, error: { message: string }) {
  // The database says why in English (the triggers): show it as is.
  return fail(`Could not save ${what}: ${error.message}`);
}

// ---- Who's here

/**
 * Who's here on a day: ticked children get their day row (who had them is the educator of the board); unticked ones
 * lose it if nothing was written for them that day.
 */
export async function setHere(educatorId: string, day: string, here: unknown, away: unknown): Promise<ActionResult> {
  const c = await context();
  if (!c) return fail("You can't do that.");
  if (!UUID_RE.test(educatorId) || !(await mayWrite(c.me, educatorId))) return fail("You can't write on this board.");
  if (!DAY_RE.test(day) || day > c.today) return fail("That day has not come yet.");
  const add = ids(here);
  const drop = ids(away).filter((id) => !add.includes(id));
  const supabase = await createClient();
  if (add.length) {
    const { error } = await supabase
      .from("daily_routine_days")
      .upsert(add.map((child_id) => ({ child_id, day, educator_id: educatorId, service_id: c.serviceId })), {
        onConflict: "child_id,day",
        ignoreDuplicates: true,
      });
    if (error) return dbError("who's here", error);
  }
  let kept = 0;
  if (drop.length) {
    // A child with any entry that day (also a deleted one: the team keeps it) stays here.
    const [days, written] = await Promise.all([
      supabase.from("daily_routine_days").select("child_id").eq("day", day).in("child_id", drop),
      supabase.from("daily_routine_entries").select("child_id").eq("day", day).in("child_id", drop),
    ]);
    if (days.error) return dbError("who's here", days.error);
    if (written.error) return dbError("who's here", written.error);
    const withEntries = new Set((written.data as { child_id: string }[]).map((r) => r.child_id));
    const rows = (days.data as { child_id: string }[]).map((r) => r.child_id);
    const empty = rows.filter((id) => !withEntries.has(id));
    kept = rows.length - empty.length;
    if (empty.length) {
      const del = await supabase.from("daily_routine_days").delete().eq("day", day).in("child_id", empty);
      if (del.error) return dbError("who's here", del.error);
    }
  }
  refresh();
  return ok(
    kept
      ? `Saved. ${kept} child${kept === 1 ? " stays" : "ren stay"} here: something was written for them that day (delete it first).`
      : "Who's here is saved.",
  );
}

// ---- Entries

export type NewEntries = {
  educatorId: string;
  day: string;
  section: string;
  at: string;
  /** The children, each with their own answer to the first one-choice question ("One row per child"). */
  children: { childId: string; answer?: string }[];
  /** The answers shared by every child. */
  answers: Answers;
  /** Meals: the meal (a meal of the Weekly Menu). */
  meal?: string;
};

/** Checks the answers of one entry of a section (and the meal of Meals). */
async function checkedAnswers(
  c: Ctx,
  section: RoutineSection,
  raw: Answers,
  meal: string | undefined,
): Promise<{ answers: Answers } | { error: string }> {
  const r = checkAnswers(contentOf(section), raw, {}, c.serviceId);
  if (!r.ok) return { error: r.error };
  const answers = r.answers;
  if (isMeals(section)) {
    const meals = await mealsOfService(c.serviceId);
    if (meals.keys.length) {
      if (!meal || !meals.keys.includes(meal)) return { error: "Choose the meal." };
      answers[MEAL_KEY] = meal;
    }
  }
  return { answers };
}

/** Adds what happened: one entry per child (Sleep: fell asleep). */
export async function addEntries(input: NewEntries): Promise<ActionResult> {
  const c = await context();
  if (!c) return fail("You can't do that.");
  if (!UUID_RE.test(input.educatorId) || !(await mayWrite(c.me, input.educatorId))) return fail("You can't write on this board.");
  const when = whenProblem(c, input.day, input.at);
  if (when) return fail(when);
  const section = routineSections(await routineDesign(c.serviceId)).find((s) => s.key === input.section);
  if (!section || section.how === "check" || section.how === "day") return fail("That section can't be added like this.");
  const kids = (Array.isArray(input.children) ? input.children : []).filter((k) => UUID_RE.test(k?.childId ?? ""));
  if (!kids.length) return fail("Tick at least one child.");
  const perChild = section.how === "child" ? perChildField(section) : null;
  const rows: Record<string, unknown>[] = [];
  for (const k of kids) {
    const raw: Answers = { ...(input.answers ?? {}) };
    if (perChild) {
      if (!k.answer) continue; // a row left empty: no entry for that child
      raw[perChild.key] = k.answer;
    }
    const a = await checkedAnswers(c, section, raw, input.meal);
    if ("error" in a) return fail(a.error);
    rows.push({
      child_id: k.childId,
      day: input.day,
      section: section.key,
      at_time: input.at,
      answers: a.answers,
      educator_id: input.educatorId,
      service_id: c.serviceId,
    });
  }
  if (!rows.length) return fail(`Choose "${perChild?.label ?? "an answer"}" for at least one child.`);
  if (isSleep(section)) {
    // Not asleep twice: a child still asleep has to wake up first.
    const supabase = await createClient();
    const { data } = await supabase
      .from("daily_routine_entries")
      .select("child_id")
      .eq("day", input.day)
      .eq("section", section.key)
      .is("end_time", null)
      .is("deleted_at", null)
      .in("child_id", rows.map((r) => r.child_id as string));
    if (data?.length) return fail("A child you ticked is already asleep: mark them as awake first.");
  }
  const supabase = await createClient();
  const { error } = await supabase.from("daily_routine_entries").insert(rows);
  if (error) return dbError("the entry", error);
  refresh();
  return ok(`${section.short}: ${rows.length === 1 ? "1 entry" : `${rows.length} entries`} added at ${input.at}.`);
}

/** A sleep check of the children asleep (their open Sleep entries). */
export async function checkSleep(entryIds: unknown, at: string, raw: Answers): Promise<ActionResult> {
  const c = await context();
  if (!c) return fail("You can't do that.");
  const entries = (await readEntries(ids(entryIds))).filter((e) => e.end === null);
  if (!entries.length) return fail("Nobody to check: they are all awake.");
  const when = whenProblem(c, entries[0].day, at);
  if (when) return fail(when);
  const sections = routineSections(await routineDesign(c.serviceId));
  const checkSection = checkSectionOf(sections);
  let answers: Answers = {};
  if (checkSection) {
    const r = checkAnswers(contentOf(checkSection), raw, {}, c.serviceId);
    if (!r.ok) return fail(r.error);
    answers = r.answers;
  }
  const supabase = await createClient();
  for (const e of entries) {
    if (!(await mayWrite(c.me, e.educatorId))) return fail("You can't write on this board.");
    if (at < e.at) return fail(`The check can't be before they fell asleep (${e.at}).`);
    const checks: Check[] = [...e.checks, { at, answers, by: c.byName }].sort((a, b) => a.at.localeCompare(b.at));
    const { error } = await supabase.from("daily_routine_entries").update({ checks }).eq("id", e.id);
    if (error) return dbError("the check", error);
  }
  refresh();
  return ok(`Sleep check at ${at}: ${entries.length === 1 ? "1 child" : `${entries.length} children`}.`);
}

/** Woke up: the end of the Sleep entries. */
export async function wakeUp(entryIds: unknown, at: string): Promise<ActionResult> {
  const c = await context();
  if (!c) return fail("You can't do that.");
  const entries = (await readEntries(ids(entryIds))).filter((e) => e.end === null);
  if (!entries.length) return fail("They are all awake already.");
  const when = whenProblem(c, entries[0].day, at);
  if (when) return fail(when);
  const supabase = await createClient();
  for (const e of entries) {
    if (!(await mayWrite(c.me, e.educatorId))) return fail("You can't write on this board.");
    if (at < e.at) return fail(`They can't wake up before they fell asleep (${e.at}).`);
    const { error } = await supabase.from("daily_routine_entries").update({ end_time: at }).eq("id", e.id);
    if (error) return dbError("the wake up", error);
  }
  refresh();
  return ok(`Awake at ${at}: ${entries.length === 1 ? "1 child" : `${entries.length} children`}.`);
}

/** Changes an entry: its time (and Sleep's end), its answers. What it said before stays in the entry ("Edited"). */
export async function editEntry(input: { id: string; at: string; end: string | null; answers: Answers; meal?: string }): Promise<ActionResult> {
  const c = await context();
  if (!c) return fail("You can't do that.");
  const [e] = await readEntries(ids([input.id]));
  if (!e) return fail("That entry is not there any more.");
  if (!(await mayWrite(c.me, e.educatorId))) return fail("You can't write on this board.");
  const when = whenProblem(c, e.day, input.at);
  if (when) return fail(when);
  const design = await routineDesign(c.serviceId);
  const section = allSections(design).find((s) => s.key === e.section);
  if (!section) return fail("That section is not in the design any more.");
  let end: string | null = null;
  if (isSleep(section) && input.end) {
    if (!TIME_RE.test(input.end) || input.end < input.at) return fail("Woke up must be after fell asleep.");
    if (e.day === c.today && input.end > c.now) return fail("That time has not come yet.");
    end = input.end;
  }
  if (isSleep(section) && !input.end && e.end) end = e.end;
  const a = await checkedAnswers(c, section, input.answers ?? {}, input.meal ?? (e.answers[MEAL_KEY] as string | undefined));
  if ("error" in a) return fail(a.error);
  const meals = (await mealsOfService(c.serviceId)).names;
  const was = `${e.at} ${entryText(section, e, meals)}`.trim();
  const edits: Edit[] = [...e.edits, { at: new Date().toISOString(), by: c.byName, was }];
  const supabase = await createClient();
  const { error } = await supabase
    .from("daily_routine_entries")
    .update({ at_time: input.at, end_time: isSleep(section) ? end : null, answers: a.answers, edits })
    .eq("id", e.id);
  if (error) return dbError("the entry", error);
  refresh();
  return ok("Entry changed. Parents see it marked as edited.");
}

/** Deletes an entry: the parents stop seeing it; the team keeps it, marked as deleted. */
export async function deleteEntry(id: string): Promise<ActionResult> {
  const c = await context();
  if (!c) return fail("You can't do that.");
  const [e] = await readEntries(ids([id]));
  if (!e) return fail("That entry is not there any more.");
  if (!(await mayWrite(c.me, e.educatorId))) return fail("You can't write on this board.");
  const supabase = await createClient();
  const { error } = await supabase
    .from("daily_routine_entries")
    .update({ deleted_at: new Date().toISOString(), deleted_by: c.me.id })
    .eq("id", e.id);
  if (error) return dbError("the entry", error);
  refresh();
  return ok("Entry deleted.");
}

// ---- Once a day

/** The answers of a "once a day" section (Day details) of one child. */
export async function saveDetails(childId: string, day: string, sectionKey: string, raw: Answers): Promise<ActionResult> {
  const c = await context();
  if (!c) return fail("You can't do that.");
  if (!UUID_RE.test(childId) || !DAY_RE.test(day)) return fail("Invalid child or day.");
  const row = await readDayRow(childId, day);
  if (!row) return fail("Mark the child as here that day first.");
  if (!(await mayWrite(c.me, row.educatorId))) return fail("You can't write on this board.");
  const section = routineSections(await routineDesign(c.serviceId)).find((s) => s.key === sectionKey && s.how === "day");
  if (!section) return fail("That section can't be saved like this.");
  const r = checkAnswers(contentOf(section), raw, {}, c.serviceId);
  if (!r.ok) return fail(r.error);
  const supabase = await createClient();
  const { error } = await supabase
    .from("daily_routine_days")
    .update({ details: { ...row.details, [section.key]: r.answers } })
    .eq("child_id", childId)
    .eq("day", day);
  if (error) return dbError(section.title, error);
  refresh();
  return ok(`${section.short} saved.`);
}
