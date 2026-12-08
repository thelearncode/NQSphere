import "server-only";
import { cache } from "react";
import { runMenuSources } from "@/lib/menu/sources";
import { TODO_PROVIDERS } from "@/lib/todo/providers";
import type { TodoList, TodoRow } from "@/lib/todo/types";

/**
 * The To do of the person who is logged in, calculated now (never stored; docs/base-todo-aprobaciones.md).
 * Once per request (React cache): Home, the bell and the menu numbers share it.
 * Only the providers of entries the person can open run (lib/menu/sources.ts, shared with Calendar). One that fails
 * does not hide the rest: its menu is named in `failed`. Order: red first, then the soonest date, then the title.
 */
export const getMyTodos = cache(async (): Promise<TodoList> => {
  const { parts, failed } = await runMenuSources(TODO_PROVIDERS, "To do");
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
