import "server-only";
import { getCurrentUser, timeZoneOf, type CurrentUser } from "@/lib/auth/current-user";
import type { AuthCode } from "@/lib/auth/codes";
import { entryByKey, type MenuEntry } from "@/lib/menu/definition";
import { canSeeEntry } from "@/lib/menu/visible";
import { createClient } from "@/lib/supabase/server";
import { todayIn } from "@/lib/time-zones";
import type { TodoContext } from "@/lib/todo/provider";

// What To do and Calendar share: each menu gives its things (to do, dates) through a "source" tied to its menu entry,
// and only the sources of entries the person can open run. One source that fails does not hide the rest: its menu is
// named in `failed`. docs/base-todo-aprobaciones.md and docs/base-calendario.md.

export type MenuSource<T> = {
  /** Unique, short: the start of every id it gives. */
  key: string;
  /** The menu entry it belongs to (lib/menu/definition.ts): its code, label and icon. */
  entryKey: string;
  /** A code needed besides the entry's. */
  needs?: AuthCode;
  load: (ctx: TodoContext) => Promise<T[]>;
};

export type SourceResults<T> = { parts: { entry: MenuEntry; items: T[] }[]; failed: string[] };

/**
 * Runs the sources the person logged in can open, with her session (RLS) and her today. `asUser`: the same person in the
 * other mode (lib/auth/modes.ts), to count what waits for her there; by default, the person in the mode she is in.
 */
export async function runMenuSources<T>(
  sources: MenuSource<T>[],
  what: string,
  asUser?: CurrentUser | null,
): Promise<SourceResults<T>> {
  const user = asUser ?? (await getCurrentUser());
  if (!user?.profile) return { parts: [], failed: [] };
  const profile = user.profile;

  const runnable = sources.flatMap((source) => {
    const entry = entryByKey(source.entryKey);
    const allowed =
      entry && canSeeEntry(entry, user.authorizations, true) && (!source.needs || user.authorizations.has(source.needs));
    return allowed ? [{ source, entry }] : [];
  });
  if (runnable.length === 0) return { parts: [], failed: [] };

  const supabase = await createClient();
  const timeZone = timeZoneOf(user);
  const ctx: TodoContext = { user: { ...user, profile }, supabase, today: todayIn(timeZone), timeZone };
  const results = await Promise.allSettled(runnable.map(({ source }) => source.load(ctx)));

  const parts: SourceResults<T>["parts"] = [];
  const failed: string[] = [];
  results.forEach((result, i) => {
    const { source, entry } = runnable[i];
    if (result.status === "rejected") {
      console.error(`${what} "${source.key}" failed:`, result.reason);
      failed.push(entry.label);
      return;
    }
    parts.push({ entry, items: result.value });
  });
  return { parts, failed: [...new Set(failed)] };
}
