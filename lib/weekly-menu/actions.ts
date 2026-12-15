"use server";

import { refresh } from "next/cache";
import { AUTH } from "@/lib/auth/codes";
import { getCurrentUser, hasAuth, timeZoneOf, type CurrentUser } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { todayIn } from "@/lib/time-zones";
import { checkAnswers } from "@/lib/forms/answers";
import type { FormContent } from "@/lib/forms/types";
import { isEducator, menuDesign, readOwnRow, readWeekToCopy } from "@/lib/weekly-menu/read";
import {
  checkDraft,
  planPublish,
  publishProblem,
  weekContent,
  weekFrom,
  weekStarted,
  type MenuDraft,
} from "@/lib/weekly-menu/model";

// What the educator does in her Weekly Menu (docs/base-weekly-menu.md, NQSphere 10/12/2026). Only she writes it
// (decided in riskcare: "solo la educadora escribe"); the database checks it again (RLS: educator_id = auth.uid()).

const isWeek = (w: unknown): w is string => typeof w === "string" && /^\d{4}-\d{2}-\d{2}$/.test(w) && weekFrom(w, w) === w;

async function educator(): Promise<CurrentUser | null> {
  const me = await getCurrentUser();
  if (!me?.service || !hasAuth(me, AUTH.CARE_WEEKLY_MENU) || !(await isEducator(me.id))) return null;
  return me;
}

/** The draft as sent, checked: the menu and the answers of "This week" (required ones only when publishing). */
function checked(raw: unknown, design: FormContent, serviceId: string, publishing: boolean): { draft: MenuDraft } | { error: string } {
  const menu = checkDraft(raw, design);
  if (!menu.ok) return { error: menu.error };
  const content = weekContent(design);
  // A draft can be incomplete: "Required" of the week questions only counts when publishing.
  const forCheck: FormContent = publishing
    ? content
    : { v: 1, sections: content.sections.map((s) => ({ ...s, fields: s.fields.map((f) => ({ ...f, required: false })) })) };
  const week = checkAnswers(forCheck, menu.draft.week, {}, serviceId);
  if (!week.ok) return { error: week.error };
  return { draft: { ...menu.draft, week: week.answers } };
}

async function write(me: CurrentUser, weekStart: string, values: Record<string, unknown>): Promise<string | null> {
  const supabase = await createClient();
  const row = await readOwnRow(me.id, weekStart);
  const now = new Date().toISOString();
  const { error } = row
    ? await supabase.from("weekly_menus").update({ ...values, updated_at: now }).eq("id", row.id)
    : await supabase
        .from("weekly_menus")
        .insert({ service_id: me.service?.id, educator_id: me.id, week_start: weekStart, ...values, updated_at: now });
  return error ? `Could not save the menu: ${error.message}` : null;
}

/** Save draft: only she sees it; the parents still read what is published. */
export async function saveMenu(weekStart: string, raw: unknown): Promise<ActionResult> {
  const me = await educator();
  if (!me?.service) return fail("Only the educator writes her weekly menu.");
  if (!isWeek(weekStart)) return fail("Invalid week.");
  const design = await menuDesign(me.service.id);
  const c = checked(raw, design, me.service.id, false);
  if ("error" in c) return fail(c.error);
  const error = await write(me, weekStart, { draft: c.draft });
  if (error) return fail(error);
  refresh();
  return ok("Draft saved. Parents still see the published menu.");
}

/** Publish: saves the draft and makes it what the parents read (once the week has started, changes are marked for them). */
export async function publishMenu(weekStart: string, raw: unknown): Promise<ActionResult> {
  const me = await educator();
  if (!me?.service) return fail("Only the educator writes her weekly menu.");
  if (!isWeek(weekStart)) return fail("Invalid week.");
  const design = await menuDesign(me.service.id);
  const c = checked(raw, design, me.service.id, true);
  if ("error" in c) return fail(c.error);
  const problem = publishProblem(c.draft, design);
  if (problem) return fail(problem);
  const row = await readOwnRow(me.id, weekStart);
  const now = new Date().toISOString();
  const today = todayIn(timeZoneOf(me));
  const published = planPublish(row?.published ?? null, c.draft, design, weekStarted(weekStart, today), now);
  const error = await write(me, weekStart, { draft: c.draft, published, published_at: now });
  if (error) return fail(error);
  refresh();
  return ok(row?.published ? "Published. Parents see the new menu." : "Published. Parents can see the menu now.");
}

/** Another week of hers, to copy into the one on the screen (nothing is saved). */
export async function weekToCopy(weekStart: string): Promise<{ draft: MenuDraft } | { error: string }> {
  const me = await educator();
  if (!me) return { error: "Only the educator writes her weekly menu." };
  if (!isWeek(weekStart)) return { error: "Invalid week." };
  try {
    const draft = await readWeekToCopy(me, weekStart);
    return draft ? { draft } : { error: "That week has no menu." };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not read that week." };
  }
}
