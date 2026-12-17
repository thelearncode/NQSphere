import "server-only";
import { weekTitle } from "@/lib/calendar/days";
import { formatDate } from "@/lib/date-format";
import type { TodoProvider } from "@/lib/todo/provider";
import type { TodoItem } from "@/lib/todo/types";
import { DAY_NAMES } from "@/lib/weekly-menu/model";
import { readMenuDue } from "@/lib/weekly-menu/today";

// To do of the Weekly Menu (docs/base-weekly-menu.md, NQSphere 10/12/2026). Only for the educator, about her own menu;
// calculated now, never stored (lib/weekly-menu/today.ts):
//   - Red (decided in riskcare, 28/11/2026): today is one of her days of care and nothing is PUBLISHED for today (a saved
//     draft does not count: the parents can't read it). It stays until she publishes today's menu. A day marked "No care"
//     asks nothing.
//   - Orange (new, Opción): from Friday, next week's menu is not published ("los lunes son due").
// The coordinator gets nothing here: she sees "Not published" in her list (Opción, a question for Irene).

export const weeklyMenuTodo: TodoProvider = {
  key: "weekly-menu",
  entryKey: "weekly-menu",
  async load({ supabase, user, today, timeZone }) {
    const due = await readMenuDue(supabase, user.id, today);
    if (!due) return [];
    const items: TodoItem[] = [];
    if (due.today) {
      items.push({
        id: `weekly-menu:today:${today}`,
        urgency: "red",
        title: "Weekly menu not published for today",
        detail: `${DAY_NAMES[due.today - 1]} ${formatDate(today, user.profile.dateFormat, timeZone)} · parents can't see what you offer today`,
        action: "Open",
        href: "/care/weekly-menu",
        due: today,
      });
    }
    if (due.nextWeek) {
      items.push({
        id: `weekly-menu:next:${due.nextWeek}`,
        urgency: "orange",
        title: "Menu for next week not published",
        detail: `${weekTitle(due.nextWeek)} · due Monday`,
        action: "Open",
        href: `/care/weekly-menu?week=${due.nextWeek}`,
        due: due.nextWeek,
      });
    }
    return items;
  },
};
