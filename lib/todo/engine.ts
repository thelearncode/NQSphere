import "server-only";
import { cache } from "react";
import { getCurrentUser, getUserInMode } from "@/lib/auth/current-user";
import type { ModeRole } from "@/lib/auth/modes";
import { runMenuSources } from "@/lib/menu/sources";
import { TODO_PROVIDERS } from "@/lib/todo/providers";
import { totalOf, type TodoList, type TodoRow } from "@/lib/todo/types";

/**
 * The To do of the person who is logged in, calculated now (never stored; docs/base-todo-aprobaciones.md).
 * Once per request (React cache): Home, the bell and the menu numbers share it.
 * Only the providers of entries the person can open run (lib/menu/sources.ts, shared with Calendar). One that fails
 * does not hide the rest: its menu is named in `failed`. Order: red first, then the soonest date, then the title.
 * `mode`: the To do the person would have in that mode (a person who is Coordinator and Service Admin); without it, in
 * the mode they are in.
 */
const todosOf = cache(async (mode: ModeRole | "current"): Promise<TodoList> => {
  const asUser = mode === "current" ? undefined : await getUserInMode(mode);
  const { parts, failed } = await runMenuSources(TODO_PROVIDERS, "To do", asUser);
  const rows: TodoRow[] = parts.flatMap(({ entry, items }) =>
    items.map((item) => ({ ...item, entryKey: entry.key, entryLabel: entry.label, entryIcon: entry.icon })),
  );
  rows.sort(
    (a, b) =>
      (a.urgency === "red" ? 0 : 1) - (b.urgency === "red" ? 0 : 1) ||
      (a.due ?? "9999").localeCompare(b.due ?? "9999") ||
      a.title.localeCompare(b.title),
  );
  return { rows, failed };
});

export const getMyTodos = () => todosOf("current");

/**
 * What waits for a person who is both Coordinator and Service Admin in the OTHER mode, and not already in this one
 * (an entry both roles have shows its To do in both modes, so it is not counted twice). 0 if they have no modes.
 */
export async function getOtherModeWaiting(): Promise<{ count: number; mode: ModeRole | null }> {
  const user = await getCurrentUser();
  if (!user?.modes) return { count: 0, mode: null };
  const [mine, other] = await Promise.all([todosOf("current"), todosOf(user.modes.other)]);
  const here = new Set(mine.rows.map((r) => r.id));
  return { count: totalOf(other.rows.filter((r) => !here.has(r.id))), mode: user.modes.other };
}
