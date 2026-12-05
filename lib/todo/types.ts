import type { MenuIconName } from "@/components/app-shell/icons";

// To do: everything a person has to do that has no time, from every menu, in one list (docs/base-todo-aprobaciones.md).
// It is calculated at the moment, never stored (Irene, 04/12/2026: "me gusta más al momento").

/** Red: overdue or blocking. Orange: to do soon. Nothing else on Home (no yellow, no purple). */
export type TodoUrgency = "red" | "orange";

/** One row of To do, as a module gives it. */
export type TodoItem = {
  /** Unique and stable: the provider key and the record, e.g. "invitations:<user id>". */
  id: string;
  urgency: TodoUrgency;
  /** What to do: "Invitation not accepted". */
  title: string;
  /** Of whom, or when: "Helen Clark · invited 9 days ago". */
  detail: string;
  /** The one button: Complete, Renew, Review, Open... */
  action: string;
  /** Where the button goes. */
  href: string;
  /** YYYY-MM-DD, to sort inside the same colour (sooner first). Optional. */
  due?: string;
  /** How many things the row stands for (default 1): "5 waiting for your approval" counts 5 in the bell and the menu. */
  count?: number;
};

/** A row ready to show: with the menu entry it comes from (its label and icon). */
export type TodoRow = TodoItem & { entryKey: string; entryLabel: string; entryIcon: MenuIconName };

/** The To do of a person. `failed`: menus whose To do could not be read (the rest is shown). */
export type TodoList = { rows: TodoRow[]; failed: string[] };

/** The small numbers of the menu: per entry key, how many and whether any is red. */
export type TodoCounts = Record<string, { count: number; red: boolean }>;

export function countByEntry(rows: TodoRow[]): TodoCounts {
  const counts: TodoCounts = {};
  for (const r of rows) {
    const c = (counts[r.entryKey] ??= { count: 0, red: false });
    c.count += r.count ?? 1;
    if (r.urgency === "red") c.red = true;
  }
  return counts;
}

/** The total of the bell. */
export const totalOf = (rows: TodoRow[]) => rows.reduce((n, r) => n + (r.count ?? 1), 0);
