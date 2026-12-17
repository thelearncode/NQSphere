import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { CurrentUser } from "@/lib/auth/current-user";
import { readContent } from "@/lib/forms/content";
import { formKind } from "@/lib/forms/kinds";
import { effectiveForm, storedAnswers } from "@/lib/forms/read";
import type { FormContent } from "@/lib/forms/types";
import { PLAN_KINDS } from "@/lib/care-plans/kinds";
import { quickItems } from "@/lib/care-plans/model";
import { addDays, mondayOf, monthGrid, weekdayOf } from "@/lib/calendar/days";
import { careOf } from "@/lib/children/read";
import { teamAccess } from "@/lib/team/links";
import { cellOf, dayOfDate, mealsOf, readDraft, readPublished } from "@/lib/weekly-menu/model";
import { menuDesign } from "@/lib/weekly-menu/read";
import {
  asAnswers,
  CARE_DAY_KEYS,
  hhmm,
  readChecks,
  readDetails,
  readEdits,
  type DayRow,
  type Entry,
  type MealNames,
} from "@/lib/daily-routine/model";

// Daily Routine, reading (docs/base-daily-routine.md, NQSphere 10/12/2026). Tables daily_routine_days (one row per
// child and day: who had them, the answers of the "once a day" sections) and daily_routine_entries (one row per child,
// section and time). Everything with the session of the person (RLS): who sees the child reads; the parent does not
// read what was deleted.

export const ROUTINE_KIND = "daily_routine";
const NOT_SET_UP = "Daily Routine is not set up yet: the database update is missing.";

function failed(error: { code?: string; message: string }, what: string): Error {
  // Only a missing table is "not set up": anything else says what it is.
  if (error.code === "42P01" || error.code === "PGRST205") return new Error(`${NOT_SET_UP} (${error.message})`);
  return new Error(`Could not read ${what}: ${error.message}`);
}

type EntryRow = {
  id: string;
  child_id: string;
  day: string;
  educator_id: string;
  section: string;
  at_time: string;
  end_time: string | null;
  answers: unknown;
  checks: unknown;
  edits: unknown;
};
const ENTRY_COLUMNS = "id, child_id, day, educator_id, section, at_time, end_time, answers, checks, edits";

export const toEntry = (r: EntryRow): Entry => ({
  id: r.id,
  childId: r.child_id,
  day: r.day,
  educatorId: r.educator_id,
  section: r.section,
  at: hhmm(r.at_time),
  end: r.end_time ? hhmm(r.end_time) : null,
  answers: asAnswers(r.answers),
  checks: readChecks(r.checks),
  edits: readEdits(r.edits),
});

type DayDbRow = { child_id: string; day: string; educator_id: string; details: unknown; entries: number };
const toDay = (r: DayDbRow): DayRow => ({
  childId: r.child_id,
  day: r.day,
  educatorId: r.educator_id,
  details: readDetails(r.details),
  entries: r.entries ?? 0,
});

/** The design of the service (its copy, else the base, else the standard one of the code). */
export async function routineDesign(serviceId: string): Promise<FormContent> {
  return (await effectiveForm(ROUTINE_KIND, serviceId)).content;
}

/** The meals of the service, in order: the questions of "Each day" of its Weekly Menu. */
export async function mealsOfService(serviceId: string): Promise<{ keys: string[]; names: MealNames }> {
  const meals = mealsOf(await menuDesign(serviceId));
  return { keys: meals.map((m) => m.key), names: Object.fromEntries(meals.map((m) => [m.key, m.label])) };
}

/** What the educator published for that day in her Weekly Menu: meal key -> text ({} if nothing published). */
export async function plannedOn(educatorId: string, day: string): Promise<Record<string, string>> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("weekly_menus")
    .select("published")
    .eq("educator_id", educatorId)
    .eq("week_start", mondayOf(day))
    .maybeSingle();
  // The menu is extra: without it (no table yet, nothing published) Meals still works.
  if (error || !data) return {};
  const p = readPublished(data.published);
  if (!p) return {};
  const d = dayOfDate(day);
  return Object.fromEntries(p.meals.map((m) => [m, cellOf(p, d, m)]).filter(([, t]) => t));
}

/**
 * Today's texts the "Change menu" window starts with: what is published and, for the meals not published, what she has
 * in her draft (Irene, 28/11/2026).
 */
export async function menuStart(educatorId: string, day: string): Promise<Record<string, string>> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("weekly_menus")
    .select("draft, published")
    .eq("educator_id", educatorId)
    .eq("week_start", mondayOf(day))
    .maybeSingle();
  if (error || !data) return {};
  const published = readPublished(data.published);
  const draft = readDraft(data.draft);
  const d = dayOfDate(day);
  const keys = [...new Set([...(published?.meals ?? []), ...(draft?.meals ?? [])])];
  return Object.fromEntries(
    keys.map((k) => [k, (published && cellOf(published, d, k)) || (draft && cellOf(draft, d, k)) || ""]).filter(([, t]) => t),
  );
}

// ---- What each child needs (Medical Conditions)

/** A medical condition of a child: its name and the quick guide of its plan. */
export type Need = { title: string; detail: string };

/**
 * The medical conditions of some children, shown next to their name in Meals and in "Here today" (mockup, 10/12/2026).
 * Only an extra: without the plans (no table, no access) the board works the same.
 */
export async function needsOf(childIds: string[]): Promise<Record<string, Need[]>> {
  const kind = PLAN_KINDS.medical_condition;
  if (!kind || !childIds.length) return {};
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("care_plans")
    .select("child_id, title, frame, answers")
    .eq("kind", kind.key)
    .neq("status", "archived")
    .in("child_id", childIds)
    .order("title");
  if (error) return {};
  const form = formKind(kind.frameKind);
  const out: Record<string, Need[]> = {};
  for (const r of data as { child_id: string; title: string; frame: unknown; answers: unknown }[]) {
    const detail = form
      ? quickItems(readContent(form, r.frame), storedAnswers(r.answers))
          .map((i) => `${i.label}: ${i.text}`)
          .join("\n")
      : "";
    (out[r.child_id] ??= []).push({ title: r.title, detail });
  }
  return out;
}

// ---- The days with something written (the dots of the calendar)

/** The days of the month grid of `month` with something written, of an educator or of a child. */
export async function writtenDays(who: { educatorId?: string; childId?: string }, month: string): Promise<string[]> {
  if (!who.childId && !who.educatorId) return [];
  const supabase = await createClient();
  const grid = monthGrid(month);
  let query = supabase
    .from("daily_routine_days")
    .select("day")
    .gt("entries", 0)
    .gte("day", grid[0])
    .lte("day", grid.at(-1) ?? month);
  query = who.childId ? query.eq("child_id", who.childId) : query.eq("educator_id", who.educatorId!);
  const { data, error } = await query;
  if (error) throw failed(error, "the calendar");
  return [...new Set((data as { day: string }[]).map((r) => r.day))];
}

// ---- The board of one educator and one day

export type BoardChild = {
  id: string;
  firstName: string;
  lastName: string;
  /** Cared for by her this day of the week (from Cared for by): ticked first in Who's here. */
  expected: boolean;
  /** Her days in Cared for by ("mon"...). */
  days: string[];
  start: string | null;
  end: string | null;
};

export type Board = {
  educatorId: string;
  educatorName: string;
  day: string;
  /** Her children on that day (Cared for by her, the row open that day), and any other child marked here that day. */
  children: BoardChild[];
  days: DayRow[];
  entries: Entry[];
  /** Days of the month shown in the calendar with something written. */
  written: string[];
  /** May the person write on this board (herself, her coordinator, who manages the team). */
  canWrite: boolean;
};

/** The board of an educator on a day. */
export async function readBoard(me: CurrentUser, educatorId: string, day: string): Promise<Board> {
  const supabase = await createClient();
  const [kids, dayRows, written, access, name] = await Promise.all([
    supabase.from("children").select("id, first_name, last_name").order("first_name").order("last_name"),
    supabase.from("daily_routine_days").select("child_id, day, educator_id, details, entries").eq("educator_id", educatorId).eq("day", day),
    writtenDays({ educatorId }, day),
    educatorId === me.id ? Promise.resolve("edit" as const) : teamAccess(educatorId),
    educatorId === me.id
      ? Promise.resolve(me.profile?.fullName ?? "")
      : supabase
          .from("app_users")
          .select("full_name")
          .eq("id", educatorId)
          .maybeSingle()
          .then((r) => (r.data?.full_name as string | undefined) ?? "Educator"),
  ]);
  if (kids.error) throw new Error(`Could not read the children: ${kids.error.message}`);
  if (dayRows.error) throw failed(dayRows.error, "the day");
  const days = (dayRows.data as DayDbRow[]).map(toDay);
  const all = kids.data as { id: string; first_name: string; last_name: string }[];
  const care = await careOf(all.map((k) => k.id));
  const weekday = CARE_DAY_KEYS[weekdayOf(day)];
  const marked = new Set(days.map((d) => d.childId));
  const children: BoardChild[] = [];
  for (const k of all) {
    const row = (care.get(k.id) ?? []).find(
      (c) => c.educatorId === educatorId && c.startsOn <= day && (!c.endsOn || c.endsOn >= day),
    );
    if (!row && !marked.has(k.id)) continue;
    children.push({
      id: k.id,
      firstName: k.first_name,
      lastName: k.last_name,
      expected: Boolean(row?.days.includes(weekday)),
      days: row?.days ?? [],
      start: row?.startTime ?? null,
      end: row?.endTime ?? null,
    });
  }
  let entries: Entry[] = [];
  if (marked.size) {
    const { data, error } = await supabase
      .from("daily_routine_entries")
      .select(ENTRY_COLUMNS)
      .eq("day", day)
      .in("child_id", [...marked])
      .is("deleted_at", null);
    if (error) throw failed(error, "the entries");
    entries = (data as EntryRow[]).map(toEntry);
  }
  return {
    educatorId,
    educatorName: name,
    day,
    children,
    days,
    entries,
    written,
    canWrite: access === "edit",
  };
}

// ---- The coordinator and who manages the team: the days of the children they see

export type StaffDay = {
  childId: string;
  childName: string;
  educatorId: string;
  educatorName: string;
  day: string;
  entries: number;
  lastAt: string | null;
  lastSection: string | null;
};

/** How many days back the list goes. */
export const STAFF_DAYS_BACK = 30;

/**
 * One row per child and day (the last STAFF_DAYS_BACK days) of the children the person sees, but her own board. With
 * `childId`: every day written for that child, hers included (the button "Daily Routine" of a child).
 */
export async function readStaffDays(me: CurrentUser, today: string, childId?: string): Promise<StaffDay[]> {
  const supabase = await createClient();
  let query = supabase
    .from("daily_routine_days")
    .select(
      "child_id, day, educator_id, entries, last_at, last_section, child:children!inner(first_name, last_name), educator:app_users!daily_routine_days_educator_id_fkey(full_name)",
    )
    .order("day", { ascending: false });
  query = childId
    ? query.eq("child_id", childId).gt("entries", 0).limit(200)
    : query.neq("educator_id", me.id).gte("day", addDays(today, -STAFF_DAYS_BACK));
  const { data, error } = await query;
  if (error) throw failed(error, "the days");
  type Row = {
    child_id: string;
    day: string;
    educator_id: string;
    entries: number;
    last_at: string | null;
    last_section: string | null;
    child: { first_name: string; last_name: string } | null;
    educator: { full_name: string } | null;
  };
  return (data as unknown as Row[]).map((r) => ({
    childId: r.child_id,
    childName: `${r.child?.first_name ?? ""} ${r.child?.last_name ?? ""}`.trim(),
    educatorId: r.educator_id,
    educatorName: r.educator?.full_name ?? "Educator",
    day: r.day,
    entries: r.entries ?? 0,
    lastAt: r.last_at ? hhmm(r.last_at) : null,
    lastSection: r.last_section,
  }));
}

// ---- The parent: the day of one of her children

export type ParentDay = {
  child: { id: string; firstName: string; lastName: string };
  children: { id: string; firstName: string; lastName: string }[];
  day: string;
  /** The day row (who had them, Day details); null = not here that day (or nothing yet). */
  row: DayRow | null;
  educatorName: string | null;
  entries: Entry[];
  /** What was on the menu that day: meal -> text. */
  planned: Record<string, string>;
  /** The days with something written of her children (newest first, the last 200). */
  past: { childId: string; day: string; entries: number }[];
};

/** The day of a child of the parent (the database only gives her own children). null = no children. */
export async function readParentDay(childId: string | undefined, day: string): Promise<ParentDay | null> {
  const supabase = await createClient();
  const { data: kids, error } = await supabase.from("children").select("id, first_name, last_name").order("first_name");
  if (error) throw new Error(`Could not read the children: ${error.message}`);
  const children = (kids as { id: string; first_name: string; last_name: string }[]).map((k) => ({
    id: k.id,
    firstName: k.first_name,
    lastName: k.last_name,
  }));
  if (!children.length) return null;
  const child = children.find((c) => c.id === childId) ?? children[0];
  const [row, entries, past] = await Promise.all([
    supabase
      .from("daily_routine_days")
      .select("child_id, day, educator_id, details, entries")
      .eq("child_id", child.id)
      .eq("day", day)
      .maybeSingle(),
    supabase.from("daily_routine_entries").select(ENTRY_COLUMNS).eq("child_id", child.id).eq("day", day).is("deleted_at", null),
    supabase
      .from("daily_routine_days")
      .select("child_id, day, entries")
      .in("child_id", children.map((c) => c.id))
      .gt("entries", 0)
      .order("day", { ascending: false })
      .limit(200),
  ]);
  if (row.error) throw failed(row.error, "the day");
  if (entries.error) throw failed(entries.error, "the entries");
  if (past.error) throw failed(past.error, "the days");
  const r = row.data as DayDbRow | null;
  // A parent can't read the people of the service: a database function gives the name of who had their child that
  // day. Without it (SQL not run yet) the page simply does not name her.
  const who = r ? await supabase.rpc("daily_routine_educator", { p_child: child.id, p_day: day }) : null;
  return {
    child,
    children,
    day,
    row: r ? toDay(r) : null,
    educatorName: typeof who?.data === "string" ? who.data : null,
    entries: (entries.data as EntryRow[]).map(toEntry),
    planned: r ? await plannedOn(r.educator_id, day) : {},
    past: (past.data as { child_id: string; day: string; entries: number }[]).map((p) => ({
      childId: p.child_id,
      day: p.day,
      entries: p.entries,
    })),
  };
}

/** The rows of some entries (to change them): only the ones not deleted. */
export async function readEntries(ids: string[]): Promise<Entry[]> {
  if (!ids.length) return [];
  const supabase = await createClient();
  const { data, error } = await supabase.from("daily_routine_entries").select(ENTRY_COLUMNS).in("id", ids).is("deleted_at", null);
  if (error) throw failed(error, "the entries");
  return (data as EntryRow[]).map(toEntry);
}

/** The day row of a child (to change its details). */
export async function readDayRow(childId: string, day: string): Promise<DayRow | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("daily_routine_days")
    .select("child_id, day, educator_id, details, entries")
    .eq("child_id", childId)
    .eq("day", day)
    .maybeSingle();
  if (error) throw failed(error, "the day");
  return data ? toDay(data as DayDbRow) : null;
}
