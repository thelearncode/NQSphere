import "server-only";
import { cache } from "react";
import { getCurrentUser, getUserInMode } from "@/lib/auth/current-user";
import type { ModeRole } from "@/lib/auth/modes";
import { entryByKey, isCareOrSafety } from "@/lib/menu/definition";
import { canSeeEntry } from "@/lib/menu/visible";
import { runMenuSources } from "@/lib/menu/sources";
import { TODO_PROVIDERS } from "@/lib/todo/providers";
import { totalOf, type ServiceOverview, type TodoList, type TodoRow } from "@/lib/todo/types";

type Everything = TodoList & { watching: boolean; doubles: TodoRow[] };

/**
 * The To do of the person who is logged in, calculated now (never stored; docs/base-todo-aprobaciones.md).
 * Once per request (React cache): Home, the bell and the menu numbers share it.
 * Only the providers of entries the person can open run (lib/menu/sources.ts, shared with Calendar). One that fails
 * does not hide the rest: its menu is named in `failed`. Order: red first, then the soonest date, then the title.
 * `mode`: the To do the person would have in that mode (a person who is Coordinator and Service Admin); without it, in
 * the mode they are in.
 * It reads everything once and splits by whose move it is (Irene, 21/12/2026): what she can do now is her To do
 * (`getMyTodos`: the bell, the menu numbers, /todo); what others have to do and she only follows is the Service overview
 * (`getServiceOverview`).
 */
const todosOf = cache(async (mode: ModeRole | "current"): Promise<Everything> => {
  const asUser = mode === "current" ? undefined : await getUserInMode(mode);
  const { parts, failed } = await runMenuSources(TODO_PROVIDERS, "To do", asUser);
  const all: TodoRow[] = parts.flatMap(({ entry, items }) =>
    items.map((item) => ({ ...item, entryKey: entry.key, entryLabel: entry.label, entryIcon: entry.icon })),
  );
  // The same thing said by two menus is said once (Irene, 22/12/2026).
  const ids = new Set(all.map((r) => r.id));
  const rows = all.filter((r) => !r.replacedBy?.some((id) => ids.has(id)));
  rows.sort(
    (a, b) =>
      // Care and Safety above everything else, then red, orange; the grey notices at the end.
      rankOf(a) - rankOf(b) ||
      URGENCY_ORDER[a.urgency] - URGENCY_ORDER[b.urgency] ||
      (a.due ?? "9999").localeCompare(b.due ?? "9999") ||
      a.title.localeCompare(b.title),
  );
  const user = asUser ?? (await getCurrentUser());
  const watching = TODO_PROVIDERS.some((p) => {
    const entry = entryByKey(p.entryKey);
    return (
      p.watches === true &&
      !!user &&
      !!entry &&
      canSeeEntry(entry, user.authorizations, true) &&
      (!p.needs || user.authorizations.has(p.needs))
    );
  });
  return { rows, failed, watching, doubles: all.filter((r) => !rows.includes(r)) };
});

const URGENCY_ORDER = { red: 0, orange: 1, info: 2 } as const;

const rankOf = (r: TodoRow) => (r.urgency === "info" ? 2 : isCareOrSafety(r.entryKey) ? 0 : 1);

const isWatch = (r: TodoRow) => r.scope === "watch";
/** Hers to do: neither followed only nor just a number of the menu. */
const isMine = (r: TodoRow) => !isWatch(r) && r.scope !== "menu";

/** Her To do: what she can do now. */
export async function getMyTodos(): Promise<TodoList> {
  const { rows, failed, doubles } = await todosOf("current");
  // The rows that are only a number of the menu travel with the doubles: not listed, counted on their menu.
  return { rows: rows.filter(isMine), failed, doubles: [...doubles.filter(isMine), ...rows.filter((r) => r.scope === "menu")] };
}

/** The situation of the service: what others have to do and she follows. */
export async function getServiceOverview(): Promise<ServiceOverview> {
  const { rows, failed, watching } = await todosOf("current");
  return { rows: rows.filter(isWatch), failed, watching };
}

/**
 * What waits for a person who is both Coordinator and Service Admin in the OTHER mode, and not already in this one
 * (an entry both roles have shows its To do in both modes, so it is not counted twice). 0 if they have no modes.
 */
export async function getOtherModeWaiting(): Promise<{ count: number; mode: ModeRole | null }> {
  const user = await getCurrentUser();
  if (!user?.modes) return { count: 0, mode: null };
  const [mine, other] = await Promise.all([todosOf("current"), todosOf(user.modes.other)]);
  const here = new Set(mine.rows.filter(isMine).map((r) => r.id));
  return { count: totalOf(other.rows.filter((r) => isMine(r) && !here.has(r.id))), mode: user.modes.other };
}
