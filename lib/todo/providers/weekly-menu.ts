import "server-only";
import { addDays, mondayOf, weekTitle } from "@/lib/calendar/days";
import { formatDate } from "@/lib/date-format";
import { storedAnswers } from "@/lib/forms/read";
import type { TodoProvider } from "@/lib/todo/provider";
import type { TodoItem } from "@/lib/todo/types";
import { careDaysOf, DAY_NAMES, dayOfDate, hasMealOn, readDraft, readPublished } from "@/lib/weekly-menu/model";

// To do of the Weekly Menu (docs/base-weekly-menu.md, NQSphere 10/12/2026). Only for the educator, about her own menu;
// calculated now, never stored:
//   - Red (decided in riskcare, 28/11/2026): today is one of her days of care and nothing is PUBLISHED for today (a saved
//     draft does not count: the parents can't read it). It stays until she publishes today's menu. A day marked "No care"
//     asks nothing.
//   - Orange (new, Opción): from Friday, next week's menu is not published ("los lunes son due").
// The coordinator gets nothing here: she sees "Not published" in her list (Opción, a question for Irene).

export const weeklyMenuTodo: TodoProvider = {
  key: "weekly-menu",
  entryKey: "weekly-menu",
  async load({ supabase, user, today, timeZone }) {
    const [roles, profile, menus] = await Promise.all([
      supabase.from("user_roles").select("role_code").eq("user_id", user.id).eq("role_code", "EDUCATOR").limit(1),
      supabase.from("team_profiles").select("answers").eq("user_id", user.id).maybeSingle(),
      supabase
        .from("weekly_menus")
        .select("week_start, draft, published")
        .eq("educator_id", user.id)
        .in("week_start", [mondayOf(today), addDays(mondayOf(today), 7)]),
    ]);
    if (roles.error) throw new Error(roles.error.message);
    if ((roles.data ?? []).length === 0) return [];
    if (menus.error) throw new Error(menus.error.message);
    const careDays = careDaysOf(storedAnswers(profile.data?.answers));
    const week = mondayOf(today);
    const next = addDays(week, 7);
    const rowOf = (w: string) => (menus.data ?? []).find((r) => r.week_start === w);
    const items: TodoItem[] = [];

    // Today.
    const day = dayOfDate(today);
    const row = rowOf(week);
    const draft = row ? readDraft(row.draft) : null;
    const published = row ? readPublished(row.published) : null;
    const plan = published ?? draft;
    const careToday = plan ? plan.days.includes(day) : careDays.includes(day);
    const noCare = Boolean(published?.noCare.includes(day) || draft?.noCare.includes(day));
    if (careToday && !noCare && !(published && hasMealOn(published, day))) {
      items.push({
        id: `weekly-menu:today:${today}`,
        urgency: "red",
        title: "Weekly menu not published for today",
        detail: `${DAY_NAMES[day - 1]} ${formatDate(today, user.profile.dateFormat, timeZone)} · parents can't see what you offer today`,
        action: "Open",
        href: "/care/weekly-menu",
        due: today,
      });
    }

    // Next week, from Friday.
    if (day >= 5 && careDays.length > 0 && !rowOf(next)?.published) {
      items.push({
        id: `weekly-menu:next:${next}`,
        urgency: "orange",
        title: "Menu for next week not published",
        detail: `${weekTitle(next)} · due Monday`,
        action: "Open",
        href: `/care/weekly-menu?week=${next}`,
        due: next,
      });
    }
    return items;
  },
};
