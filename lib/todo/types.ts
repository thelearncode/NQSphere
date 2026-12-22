import type { MenuIconName } from "@/components/app-shell/icons";
import { isCareOrSafety } from "@/lib/menu/definition";

// To do: everything a person has to do that has no time, from every menu, in one list (docs/base-todo-aprobaciones.md).
// It is calculated at the moment, never stored (Irene, 04/12/2026: "me gusta más al momento").

/**
 * Red: overdue or blocking. Orange: to do soon. Nothing else on Home (no yellow, no purple), except "info": a grey notice
 * that something of yours is waiting for somebody else (a plan of the child waiting for the parent's signature); it asks
 * nothing of the person. The module says whether it counts in the bell and the menu (`count: 0` = it does not).
 */
export type TodoUrgency = "red" | "orange" | "info";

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
  /** Ids of rows that say the same thing from another menu: when one of them is in the list, this row is not (no doubles). */
  replacedBy?: string[];
  /** YYYY-MM-DD, to sort inside the same colour (sooner first). Optional. */
  due?: string;
  /** How many things the row stands for (default 1): "5 waiting for your approval" counts 5 in the bell and the menu. */
  count?: number;
  /**
   * Whose move it is (Irene, 21/12/2026). "mine" (default): she can do it now: it is her To do, and it counts in the bell and
   * the menu. "watch": others have to do it and she only follows it (an educator's documents): it goes to the Service
   * overview, not to To do. Decided row by row: a module can give both (docs/base-todo-aprobaciones.md).
   * "menu": only the number on the menu, in no list and not in the bell: an alert of an educator her coordinator sees
   * on the menu but that is not a to do of hers (Irene, 22/12/2026).
   */
  scope?: "mine" | "watch" | "menu";
};

/** A row ready to show: with the menu entry it comes from (its label and icon). */
export type TodoRow = TodoItem & { entryKey: string; entryLabel: string; entryIcon: MenuIconName };

/** The To do of a person. `failed`: menus whose To do could not be read (the rest is shown). */
export type TodoList = {
  rows: TodoRow[];
  failed: string[];
  /** Rows another menu already says (replacedBy): not listed again, but their own menu keeps its number. */
  doubles?: TodoRow[];
};

/**
 * The situation of the service for who follows it: the rows others have to act on (`rows`), and whether this person
 * follows anything at all (`watching`: to tell "everything is in order" from "not for you").
 */
export type ServiceOverview = { rows: TodoRow[]; failed: string[]; watching: boolean };

/** One line of the Service overview card: everything of one menu in a line (red if any row is red). */
export type OverviewLine = {
  entryKey: string;
  entryLabel: string;
  entryIcon: MenuIconName;
  entryHref: string;
  red: boolean;
  title: string;
  detail: string;
  action: string;
  href: string;
  /** How many things the line stands for. */
  count: number;
};

export function overviewLines(rows: TodoRow[], hrefOf: (entryKey: string) => string): OverviewLine[] {
  const byEntry = new Map<string, TodoRow[]>();
  for (const r of rows) byEntry.set(r.entryKey, [...(byEntry.get(r.entryKey) ?? []), r]);
  const lines = [...byEntry.values()].map((group): OverviewLine => {
    const first = group[0];
    const count = group.reduce((n, r) => n + (r.count ?? 1), 0);
    const one = group.length === 1;
    return {
      entryKey: first.entryKey,
      entryLabel: first.entryLabel,
      entryIcon: first.entryIcon,
      entryHref: hrefOf(first.entryKey),
      red: group.some((r) => r.urgency === "red"),
      title: one ? first.title : `${count} things to follow up`,
      detail: one ? first.detail : group.slice(0, 2).map((r) => r.title).join(" · ") + (group.length > 2 ? "…" : ""),
      action: one ? first.action : "Open",
      href: one ? first.href : hrefOf(first.entryKey),
      count,
    };
  });
  // Care and Safety first, then red (the rows already come sorted, so the first of each menu is its most urgent), then the
  // most things.
  return lines.sort((a, b) => Number(isCareOrSafety(b.entryKey)) - Number(isCareOrSafety(a.entryKey)) || Number(b.red) - Number(a.red) || b.count - a.count || a.entryLabel.localeCompare(b.entryLabel));
}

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
