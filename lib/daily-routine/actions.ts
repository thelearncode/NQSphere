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
import { mondayOf } from "@/lib/calendar/days";
import { dayOfDate, MEAL_TEXT_MAX, mealsOf, planPublish, weekStarted, type MenuDraft } from "@/lib/weekly-menu/model";
import { isEducator, menuDesign, readMyWeek, readOwnRow } from "@/lib/weekly-menu/read";
import { mealsOfService, plannedOn, readDayRow, readEntries, routineDesign, writtenDays } from "@/lib/daily-routine/read";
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
  perChildText,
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
  // One child, one day, one educator: a child marked by another is left with them, and the screen says so.
  let elsewhere = "";
  if (add.length) {
    const mine = await supabase.from("daily_routine_days").select("child_id").eq("day", day).eq("educator_id", educatorId).in("child_id", add);
    if (mine.error) return dbError("who's here", mine.error);
    const got = new Set((mine.data as { child_id: string }[]).map((r) => r.child_id));
    const other = add.filter((id) => !got.has(id));
    if (other.length) {
      const { data } = await supabase.from("children").select("first_name").in("id", other);
      const names = ((data ?? []) as { first_name: string }[]).map((k) => k.first_name).join(", ") || `${other.length} child(ren)`;
      elsewhere = ` ${names}: already with another educator that day.`;
    }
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
  const saved = kept
    ? `Saved. ${kept} child${kept === 1 ? " stays" : "ren stay"} here: something was written for them that day (delete it first).`
    : "Who's here is saved.";
  return ok(saved + elsewhere);
}

// ---- Entries

export type NewEntries = {
  educatorId: string;
  day: string;
  section: string;
  at: string;
  /** Sleep written afterwards (a past day): when they woke up. */
  end?: string;
  /** The children, each with their own answer to the first one-choice question ("One row per child") and comment. */
  children: { childId: string; answer?: string; comment?: string }[];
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
  let end: string | null = null;
  if (isSleep(section) && input.end) {
    if (!TIME_RE.test(input.end) || input.end < input.at) return fail("Woke up must be after fell asleep.");
    if (input.day === c.today && input.end > c.now) return fail("That time has not come yet.");
    end = input.end;
  }
  // Today, a meal that is not on the menu can't be written (Irene, 28/11/2026): the menu is filled in first.
  if (isMeals(section) && input.day === c.today) {
    const meals = await mealsOfService(c.serviceId);
    if (input.meal && meals.keys.includes(input.meal) && !(await plannedOn(input.educatorId, input.day))[input.meal]) {
      return fail(`There is no menu for ${meals.names[input.meal]} today: it has to be filled in the Weekly Menu first.`);
    }
  }
  const perChild = section.how === "child" ? perChildField(section) : null;
  const ownText = section.how === "child" ? perChildText(section) : null;
  const rows: Record<string, unknown>[] = [];
  for (const k of kids) {
    const raw: Answers = { ...(input.answers ?? {}) };
    if (perChild) {
      if (!k.answer) continue; // a row left empty: no entry for that child
      raw[perChild.key] = k.answer;
    }
    if (ownText && k.comment?.trim()) raw[ownText.key] = k.comment;
    const a = await checkedAnswers(c, section, raw, input.meal);
    if ("error" in a) return fail(a.error);
    rows.push({
      child_id: k.childId,
      day: input.day,
      section: section.key,
      at_time: input.at,
      ...(end ? { end_time: end } : {}),
      answers: a.answers,
      educator_id: input.educatorId,
      service_id: c.serviceId,
    });
  }
  if (!rows.length) return fail(`Choose "${perChild?.label ?? "an answer"}" for at least one child.`);
  if (isSleep(section) && !end) {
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

/** A sleep check of the children asleep (their open Sleep entries): each child their own answers. */
export async function checkSleep(items: { id: string; answers: Answers }[], at: string): Promise<ActionResult> {
  const c = await context();
  if (!c) return fail("You can't do that.");
  const given = new Map((Array.isArray(items) ? items : []).map((i) => [i?.id, i?.answers ?? {}]));
  const entries = (await readEntries(ids([...given.keys()]))).filter((e) => e.end === null);
  if (!entries.length) return fail("Nobody to check: they are all awake.");
  const when = whenProblem(c, entries[0].day, at);
  if (when) return fail(when);
  const checkSection = checkSectionOf(routineSections(await routineDesign(c.serviceId)));
  // Everything is checked before anything is saved: no half check.
  const rows: { id: string; checks: Check[] }[] = [];
  for (const e of entries) {
    if (!(await mayWrite(c.me, e.educatorId))) return fail("You can't write on this board.");
    if (at < e.at) return fail(`The check can't be before they fell asleep (${e.at}).`);
    let answers: Answers = {};
    if (checkSection) {
      const r = checkAnswers(contentOf(checkSection), given.get(e.id) ?? {}, {}, c.serviceId);
      if (!r.ok) return fail(r.error);
      answers = r.answers;
    }
    rows.push({ id: e.id, checks: [...e.checks, { at, answers, by: c.byName }].sort((a, b) => a.at.localeCompare(b.at)) });
  }
  const supabase = await createClient();
  for (const row of rows) {
    const { error } = await supabase.from("daily_routine_entries").update({ checks: row.checks }).eq("id", row.id);
    if (error) return dbError("the check", error);
  }
  refresh();
  return ok(`Sleep check at ${at}: ${rows.length === 1 ? "1 child" : `${rows.length} children`}.`);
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

// ---- Today's menu, from Meals

/**
 * "Change menu" (Irene, 28/11/2026): what the educator writes here is her Weekly Menu as if she did it on its screen,
 * but only TODAY is published: the other days, published or not, are not touched. The parents see the change marked.
 */
export async function changeTodayMenu(texts: Record<string, string>): Promise<ActionResult> {
  const c = await context();
  if (!c || !hasAuth(c.me, AUTH.CARE_WEEKLY_MENU) || !(await isEducator(c.me.id))) return fail("Only the educator changes her menu.");
  const design = await menuDesign(c.serviceId);
  const meals = mealsOf(design);
  const today: Record<string, string> = {};
  for (const m of meals) {
    const t = typeof texts?.[m.key] === "string" ? texts[m.key].trim().slice(0, MEAL_TEXT_MAX) : "";
    if (t) today[m.key] = t;
  }
  if (!Object.keys(today).length) return fail("Write at least one meal.");
  const missing = meals.filter((m) => m.required && !today[m.key]).map((m) => m.label);
  if (missing.length) return fail(`Write ${missing.join(", ")}: your service asks for it every day.`);

  const week = mondayOf(c.today);
  const day = dayOfDate(c.today);
  const mine = await readMyWeek(c.me, week);
  const withToday = (m: MenuDraft): MenuDraft => ({
    ...m,
    days: [...new Set([...m.days, day])].sort((a, b) => a - b),
    noCare: m.noCare.filter((d) => d !== day),
    meals: meals.filter((x) => m.meals.includes(x.key) || today[x.key]).map((x) => x.key),
    cells: { ...m.cells, [String(day)]: today },
  });
  const now = new Date().toISOString();
  const base: MenuDraft = mine.published ?? { ...mine.draft, cells: {} };
  const published = planPublish(mine.published, withToday(base), design, weekStarted(week, c.today), now);
  const values = { draft: withToday(mine.draft), published, published_at: now, updated_at: now };
  const row = await readOwnRow(c.me.id, week);
  const supabase = await createClient();
  const { error } = row
    ? await supabase.from("weekly_menus").update(values).eq("id", row.id)
    : await supabase.from("weekly_menus").insert({ ...values, service_id: c.serviceId, educator_id: c.me.id, week_start: week });
  if (error) return dbError("the menu", error);
  refresh();
  return ok("Published. Parents see today's menu.");
}

// ---- The calendar

/** The days with something written in another month of the calendar. */
export async function monthMarks(who: { educatorId?: string; childId?: string }, month: string): Promise<string[]> {
  const c = await context();
  if (!c || !DAY_RE.test(month) || !UUID_RE.test(who?.childId ?? who?.educatorId ?? "")) return [];
  return writtenDays(who, month);
}
