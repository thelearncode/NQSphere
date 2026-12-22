import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { addDays, mondayOf } from "@/lib/calendar/days";
import { storedAnswers } from "@/lib/forms/read";
import { careDaysOf, dayOfDate, missingToday, readDraft, readPublished } from "@/lib/weekly-menu/model";

// What is due of the educator's own menu, for To do and for the window when she comes in (docs/base-weekly-menu.md).

export type MenuDue = {
  /** Today's day number when nothing is published for a day of care; null = nothing due today. */
  today: number | null;
  /** From Friday: the Monday of next week when it is not published; null otherwise. */
  nextWeek: string | null;
};

/** null = the person is not an educator. A relief educator has no home of her own: nothing is ever due (Opción). */
export async function readMenuDue(
  supabase: SupabaseClient,
  userId: string,
  today: string,
  // Her coordinator looking at her file (Follow-up): she is an educator, and the roles of another person may not be readable.
  options: { knownEducator?: boolean } = {},
): Promise<MenuDue | null> {
  const week = mondayOf(today);
  const next = addDays(week, 7);
  const [roles, profile, menus] = await Promise.all([
    options.knownEducator
      ? Promise.resolve({ data: [{ role_code: "EDUCATOR" }], error: null })
      : supabase.from("user_roles").select("role_code").eq("user_id", userId).eq("role_code", "EDUCATOR").limit(1),
    supabase.from("team_profiles").select("answers").eq("user_id", userId).maybeSingle(),
    supabase.from("weekly_menus").select("week_start, draft, published").eq("educator_id", userId).in("week_start", [week, next]),
  ]);
  if (roles.error) throw new Error(roles.error.message);
  if ((roles.data ?? []).length === 0) return null;
  if (menus.error) throw new Error(menus.error.message);
  const answers = storedAnswers(profile.data?.answers);
  if (answers.relief_only === "yes") return { today: null, nextWeek: null };
  const careDays = careDaysOf(answers);
  const rowOf = (w: string) => (menus.data ?? []).find((r) => r.week_start === w);
  const day = dayOfDate(today);
  const row = rowOf(week);
  const missing = missingToday(row ? readDraft(row.draft) : null, row ? readPublished(row.published) : null, careDays, day);
  return {
    today: missing ? day : null,
    nextWeek: day >= 5 && careDays.length > 0 && !rowOf(next)?.published ? next : null,
  };
}
