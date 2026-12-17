import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { CurrentUser } from "@/lib/auth/current-user";
import { effectiveForm } from "@/lib/forms/read";
import { readAnswersOf } from "@/lib/forms/records";
import { addDays, mondayOf } from "@/lib/calendar/days";
import { teamAccess } from "@/lib/team/links";
import type { FormContent } from "@/lib/forms/types";
import {
  careDaysOf,
  fitDraft,
  mealCount,
  newDraft,
  readDraft,
  readPublished,
  type MenuDraft,
  type MenuPublished,
} from "@/lib/weekly-menu/model";

// Weekly Menu, reading (docs/base-weekly-menu.md, NQSphere 10/12/2026). Table weekly_menus: one row per educator and
// week, with the draft and what is published. Everything with the session of the person (RLS): the educator reads and
// writes her own; who sees her records (her coordinators, who manages the team, SERVICE.ALL_DATA) reads them
// (public.can_see_team_member). Parents, assistants and reliefs never read the table: they get only what is published,
// through parent_menus and shared_menus.

export const MENU_KIND = "weekly_menu";
const NOT_SET_UP = "The weekly menu is not set up yet: the database update is missing.";

type Row = {
  id: string;
  educator_id: string;
  week_start: string;
  draft: unknown;
  published: unknown;
  published_at: string | null;
};
const COLUMNS = "id, educator_id, week_start, draft, published, published_at";

/** A missing table (the SQL not run yet) says so; anything else is an error. */
function failed(error: { code?: string; message: string }): Error {
  if (error.code === "42P01" || error.code === "PGRST205" || /weekly_menus/.test(error.message)) return new Error(NOT_SET_UP);
  return new Error(`Could not read the weekly menu: ${error.message}`);
}

/** Is the person an educator? (by the code of the role: its name can change). Only an educator has a menu. */
export async function isEducator(userId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("user_roles")
    .select("role_code")
    .eq("user_id", userId)
    .eq("role_code", "EDUCATOR")
    .limit(1);
  if (error) throw new Error(`Could not read the roles: ${error.message}`);
  return (data ?? []).length > 0;
}

/** The design of the service (its copy, else the base, else the standard one of the code). */
export async function menuDesign(serviceId: string): Promise<FormContent> {
  return (await effectiveForm(MENU_KIND, serviceId)).content;
}

export type MyWeek = {
  design: FormContent;
  draft: MenuDraft;
  published: MenuPublished | null;
  publishedAt: string | null;
  /** The menus of other weeks she can copy (newest first): the week and how many meals. */
  others: { weekStart: string; meals: number; published: boolean }[];
};

/** The menu of the educator logged in for one week; a new week starts from her days of care and last week's meals. */
export async function readMyWeek(me: CurrentUser, weekStart: string): Promise<MyWeek> {
  const serviceId = me.service?.id ?? "";
  const supabase = await createClient();
  const [design, rows] = await Promise.all([
    menuDesign(serviceId),
    supabase
      .from("weekly_menus")
      .select(COLUMNS)
      .eq("educator_id", me.id)
      .gte("week_start", addDays(weekStart, -7 * 26))
      .lte("week_start", addDays(weekStart, 7 * 8))
      .order("week_start", { ascending: false }),
  ]);
  if (rows.error) throw failed(rows.error);
  const all = (rows.data ?? []) as Row[];
  const row = all.find((r) => r.week_start === weekStart);
  let draft = row ? readDraft(row.draft) : null;
  if (!draft) {
    const profile = (await readAnswersOf("team_member", [me.id])).get(me.id);
    const last = all.find((r) => r.week_start < weekStart);
    draft = newDraft(careDaysOf(profile), design, last ? (readDraft(last.draft)?.meals ?? null) : null);
  }
  const others = all
    .filter((r) => r.week_start !== weekStart)
    .map((r) => {
      const d = readPublished(r.published) ?? readDraft(r.draft);
      return { weekStart: r.week_start, meals: d ? mealCount(d) : 0, published: r.published !== null };
    })
    .filter((o) => o.meals > 0);
  return {
    design,
    draft: fitDraft(draft, design),
    published: row ? readPublished(row.published) : null,
    publishedAt: row?.published_at ?? null,
    others,
  };
}

/** Another week of hers, to copy: what she published, else her draft. */
export async function readWeekToCopy(me: CurrentUser, weekStart: string): Promise<MenuDraft | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("weekly_menus")
    .select(COLUMNS)
    .eq("educator_id", me.id)
    .eq("week_start", weekStart)
    .maybeSingle();
  if (error) throw failed(error);
  if (!data) return null;
  const r = data as Row;
  return readPublished(r.published) ?? readDraft(r.draft);
}

/** The row of one week of hers (to write it). */
export async function readOwnRow(educatorId: string, weekStart: string): Promise<{ id: string; published: MenuPublished | null } | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("weekly_menus")
    .select("id, published")
    .eq("educator_id", educatorId)
    .eq("week_start", weekStart)
    .maybeSingle();
  if (error) throw failed(error);
  return data ? { id: data.id as string, published: readPublished(data.published) } : null;
}

// ---- The parent: what the educators of her children published

export type ParentMenu = {
  educatorId: string;
  educatorName: string;
  /** Her children (first names) with this educator that week. */
  children: string[];
  published: MenuPublished | null;
};

/**
 * One week for the parent: one entry per educator of her children. Only through the database function parent_menus,
 * which gives what is published and never the draft (the table itself is closed to parents).
 */
export async function readParentMenus(weekStart: string): Promise<ParentMenu[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("parent_menus", { p_week: weekStart });
  if (error) {
    if (error.code === "PGRST202" || error.code === "42883") {
      throw new Error("The weekly menu for parents is not set up yet: the database update is missing.");
    }
    throw failed(error);
  }
  return ((data ?? []) as { educator_id: string; educator_name: string | null; children: string[] | null; published: unknown }[])
    .map((r) => ({
      educatorId: r.educator_id,
      educatorName: r.educator_name ?? "Educator",
      children: r.children ?? [],
      published: readPublished(r.published),
    }))
    .sort((a, b) => a.educatorName.localeCompare(b.educatorName));
}

/**
 * The same for the assistant and the relief: what the educators they work with published (Opción: they read, only the
 * educator writes). Through the database function shared_menus; null = that database update is missing.
 */
export async function readSharedMenus(weekStart: string): Promise<ParentMenu[] | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("shared_menus", { p_week: weekStart });
  if (error) {
    if (error.code === "PGRST202" || error.code === "42883") return null;
    throw failed(error);
  }
  return ((data ?? []) as { educator_id: string; educator_name: string | null; published: unknown }[])
    .map((r) => ({
      educatorId: r.educator_id,
      educatorName: r.educator_name ?? "Educator",
      children: [],
      published: readPublished(r.published),
    }))
    .sort((a, b) => a.educatorName.localeCompare(b.educatorName));
}

// ---- The coordinator and who manages the team: the menus of the educators they see

export type StaffRow = {
  id: string | null;
  educatorId: string;
  educatorName: string;
  weekStart: string;
  meals: number;
  publishedAt: string | null;
  /** Meals changed during their week (what the parents saw marked). */
  changes: number;
};

/** How many weeks back the list goes (and every week ahead that was published). */
export const STAFF_WEEKS_BACK = 12;

/**
 * One row per educator and PUBLISHED week (the last STAFF_WEEKS_BACK weeks and the ones ahead), and for the current
 * week a "Not published" row for each educator the person sees who has not published it. A draft is the educator's own:
 * never shown. `onlyEducator`: the list of one educator (from her file in The Team).
 */
export async function readStaffRows(me: CurrentUser, today: string, onlyEducator?: string): Promise<StaffRow[]> {
  const supabase = await createClient();
  const thisWeek = mondayOf(today);
  let query = supabase
    .from("weekly_menus")
    .select(`${COLUMNS}, educator:app_users!weekly_menus_educator_id_fkey(full_name)`)
    .not("published", "is", null)
    .neq("educator_id", me.id)
    .gte("week_start", addDays(thisWeek, -7 * STAFF_WEEKS_BACK))
    .order("week_start", { ascending: false });
  if (onlyEducator) query = query.eq("educator_id", onlyEducator);
  const [menus, educators] = await Promise.all([
    query,
    supabase
      .from("app_users")
      .select("id, full_name, user_roles!inner(role_code)")
      .eq("service_id", me.service?.id ?? "")
      .neq("status", "archived")
      .eq("user_roles.role_code", "EDUCATOR")
      .neq("id", me.id),
  ]);
  if (menus.error) throw failed(menus.error);
  if (educators.error) throw new Error(`Could not read the educators: ${educators.error.message}`);
  const rows: StaffRow[] = ((menus.data ?? []) as unknown as (Row & { educator: { full_name: string } | null })[]).map((r) => {
    const p = readPublished(r.published);
    return {
      id: r.id,
      educatorId: r.educator_id,
      educatorName: r.educator?.full_name ?? "Educator",
      weekStart: r.week_start,
      meals: p ? mealCount(p) : 0,
      publishedAt: r.published_at,
      changes: p ? Object.values(p.marks).reduce((n, m) => n + Object.keys(m).length, 0) : 0,
    };
  });
  // Who has not published this week: only the educators whose records the person sees (the database decides).
  const list = (educators.data as unknown as { id: string; full_name: string }[]).filter(
    (e) => !onlyEducator || e.id === onlyEducator,
  );
  const access = await Promise.all(list.map((e) => teamAccess(e.id)));
  const done = new Set(rows.filter((r) => r.weekStart === thisWeek).map((r) => r.educatorId));
  list.forEach((e, i) => {
    if (access[i] && !done.has(e.id)) {
      rows.push({ id: null, educatorId: e.id, educatorName: e.full_name, weekStart: thisWeek, meals: 0, publishedAt: null, changes: 0 });
    }
  });
  return rows.sort((a, b) => b.weekStart.localeCompare(a.weekStart) || a.educatorName.localeCompare(b.educatorName));
}

export type ShownMenu = {
  id: string;
  educatorId: string;
  educatorName: string;
  weekStart: string;
  published: MenuPublished;
  publishedAt: string | null;
};

/** A published menu, as the parents read it (the page of the coordinator). null = not there or not hers to see. */
export async function readPublishedMenu(id: string): Promise<ShownMenu | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("weekly_menus")
    .select(`${COLUMNS}, educator:app_users!weekly_menus_educator_id_fkey(full_name)`)
    .eq("id", id)
    .maybeSingle();
  if (error) throw failed(error);
  if (!data) return null;
  const r = data as unknown as Row & { educator: { full_name: string } | null };
  const published = readPublished(r.published);
  if (!published) return null;
  return {
    id: r.id,
    educatorId: r.educator_id,
    educatorName: r.educator?.full_name ?? "Educator",
    weekStart: r.week_start,
    published,
    publishedAt: r.published_at,
  };
}
