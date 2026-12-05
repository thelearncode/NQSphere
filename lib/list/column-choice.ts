// What a person chose with Columns in a list (lib/list/columns.ts reads it, lib/list/column-actions.ts saves it).
// Pure: used by the server and by the list. Only what differs from the list's own choice is kept, so a column the
// list gains later comes with the list's choice: `show` per column she changed; `order` all the column keys in the order
// she put them, or empty if she never moved one (Irene, 05/12/2026: "se pueden elegir las columnas, pero no el orden").

export type ColumnChoice = { show: Record<string, boolean>; order: string[] };

export const NO_CHOICE: ColumnChoice = { show: {}, order: [] };

/** What is saved, as it is now or as it was first saved (only the ticks, before the order existed). */
export function columnChoiceOf(saved: unknown): ColumnChoice {
  if (!saved || typeof saved !== "object" || Array.isArray(saved)) return NO_CHOICE;
  const o = saved as Record<string, unknown>;
  const isNew = "show" in o || "order" in o;
  const showRaw = (isNew ? o.show : o) as Record<string, unknown> | undefined;
  const show = Object.fromEntries(
    Object.entries(showRaw && typeof showRaw === "object" ? showRaw : {}).filter(([, v]) => typeof v === "boolean"),
  ) as Record<string, boolean>;
  const order = isNew && Array.isArray(o.order) ? o.order.filter((k): k is string => typeof k === "string") : [];
  return { show, order };
}

/** The columns in the order she chose; columns she never placed keep the list's order, after hers. */
export function inChosenOrder<T extends { key: string }>(columns: T[], order: string[]): T[] {
  if (!order.length) return columns;
  const at = new Map(order.map((k, i) => [k, i]));
  return [...columns].sort((a, b) => (at.get(a.key) ?? order.length + columns.indexOf(a)) - (at.get(b.key) ?? order.length + columns.indexOf(b)));
}
