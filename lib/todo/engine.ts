import "server-only";
import { cache } from "react";
import { getCurrentUser, timeZoneOf } from "@/lib/auth/current-user";
import { entryByKey } from "@/lib/menu/definition";
import { canSeeEntry } from "@/lib/menu/visible";
import { createClient } from "@/lib/supabase/server";
import { todayIn } from "@/lib/time-zones";
import { TODO_PROVIDERS } from "@/lib/todo/providers";
import type { TodoList, TodoRow } from "@/lib/todo/types";

/**
 * The To do of the person who is logged in, calculated now (never stored; docs/base-todo-aprobaciones.md).
 * Once per request (React cache): Home, the bell and the menu numbers share it.
 * Only the providers of entries the person can open run. One that fails does not hide the rest: its menu is named in
 * `failed`. Order: red first, then the soonest date, then the title.
 */
export const getMyTodos = cache(async (): Promise<TodoList> => {
  const user = await getCurrentUser();
  if (!user?.profile) return { rows: [], failed: [] };
  const profile = user.profile;

  const runnable = TODO_PROVIDERS.flatMap((provider) => {
    const entry = entryByKey(provider.entryKey);
    const allowed =
      entry && canSeeEntry(entry, user.authorizations, true) && (!provider.needs || user.authorizations.has(provider.needs));
    return allowed ? [{ provider, entry }] : [];
  });
  if (runnable.length === 0) return { rows: [], failed: [] };

  const supabase = await createClient();
  const timeZone = timeZoneOf(user);
  const ctx = { user: { ...user, profile }, supabase, today: todayIn(timeZone), timeZone };
  const results = await Promise.allSettled(runnable.map(({ provider }) => provider.load(ctx)));

  const rows: TodoRow[] = [];
  const failed: string[] = [];
  results.forEach((result, i) => {
    const { provider, entry } = runnable[i];
    if (result.status === "rejected") {
      console.error(`To do "${provider.key}" failed:`, result.reason);
      failed.push(entry.label);
      return;
    }
    for (const item of result.value) {
      rows.push({ ...item, entryKey: entry.key, entryLabel: entry.label, entryIcon: entry.icon });
    }
  });

  rows.sort(
    (a, b) =>
      (a.urgency === "red" ? 0 : 1) - (b.urgency === "red" ? 0 : 1) ||
      (a.due ?? "9999").localeCompare(b.due ?? "9999") ||
      a.title.localeCompare(b.title),
  );
  return { rows, failed: [...new Set(failed)] };
});
