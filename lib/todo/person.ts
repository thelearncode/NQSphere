import "server-only";
import { getCurrentUser, timeZoneOf, type CurrentUser } from "@/lib/auth/current-user";
import { entryByKey } from "@/lib/menu/definition";
import { canSeeEntry } from "@/lib/menu/visible";
import { createClient } from "@/lib/supabase/server";
import { todayIn } from "@/lib/time-zones";
import { TODO_PROVIDERS } from "@/lib/todo/providers";
import type { TodoContext, TodoPerson } from "@/lib/todo/provider";
import type { TodoItem } from "@/lib/todo/types";

/**
 * The To do of ANOTHER person, calculated now with the same providers as her own To do (Irene, 21/12/2026: in Follow-up,
 * "todo lo que tenga en su to do"). One source: what the app asks of her is what her coordinator sees, never a copy of the
 * rules. Only the providers of entries SHE can open run, with the session of the person who looks (RLS: only what that
 * person may read) and her as the user. Each provider says how it reads for her (`forPerson`, lib/todo/provider.ts).
 *   - `items`: what she has to do, with the link already pointed to her file or to the screen of the one who looks.
 *   - `notYet`: menus whose To do is hers but is not connected yet (named, so nothing is hidden by accident).
 *   - `failed`: menus that could not be read (the rest is shown).
 */
export type PersonTodos = { items: (TodoItem & { entryLabel: string })[]; notYet: string[]; failed: string[] };

export async function readTodosOfPerson(person: TodoPerson): Promise<PersonTodos> {
  const [viewer, supabase] = await Promise.all([getCurrentUser(), createClient()]);
  if (!viewer?.profile || !viewer.service) return { items: [], notYet: [], failed: [] };
  const codes = await supabase.rpc("authorizations_of_user", { p_user_id: person.id });
  if (codes.error) throw new Error(`Could not read what ${person.name} can open: ${codes.error.message}`);
  const authorizations = new Set((Array.isArray(codes.data) ? codes.data : []).filter((c): c is string => typeof c === "string"));

  // Her as the user of the provider; the date format is the one of who looks.
  const her: CurrentUser & { profile: NonNullable<CurrentUser["profile"]> } = {
    id: person.id,
    email: null,
    profile: { fullName: person.name, status: "active", dateFormat: viewer.profile.dateFormat },
    service: viewer.service,
    roles: [],
    roleCodes: [],
    authorizations,
    modes: null,
  };
  const timeZone = timeZoneOf(viewer);
  const ctx: TodoContext = { user: her, supabase, today: todayIn(timeZone), timeZone };

  const runnable = TODO_PROVIDERS.flatMap((source) => {
    const entry = entryByKey(source.entryKey);
    const allowed = entry && canSeeEntry(entry, authorizations, true) && (!source.needs || authorizations.has(source.needs));
    return allowed && source.forPerson ? [{ source, entry }] : [];
  });

  const notYet = [...new Set(runnable.filter((r) => r.source.forPerson?.how === "not-yet").map((r) => r.entry.label))];
  const toRun = runnable.filter((r) => r.source.forPerson?.how === "as-her" || r.source.forPerson?.how === "own");
  const results = await Promise.allSettled(
    toRun.map(({ source }) => {
      const how = source.forPerson!;
      return how.how === "own" ? how.load(ctx, person) : source.load(ctx);
    }),
  );

  const items: PersonTodos["items"] = [];
  const failed: string[] = [];
  results.forEach((result, i) => {
    const { source, entry } = toRun[i];
    if (result.status === "rejected") {
      console.error(`To do of a person "${source.key}" failed:`, result.reason);
      // With the reason, short, so it can be pasted to see what is wrong.
      const why = result.reason instanceof Error ? result.reason.message : String(result.reason);
      failed.push(`${entry.label} (${why.slice(0, 90)})`);
      return;
    }
    const how = source.forPerson!;
    for (const item of result.value) {
      const href = how.how === "as-her" && how.href ? how.href(item, person) : item.href;
      items.push({ ...item, href, entryLabel: entry.label });
    }
  });
  items.sort(
    (a, b) =>
      (a.urgency === "red" ? 0 : 1) - (b.urgency === "red" ? 0 : 1) ||
      (a.due ?? "9999").localeCompare(b.due ?? "9999") ||
      a.title.localeCompare(b.title),
  );
  return { items, notYet, failed: [...new Set(failed)] };
}
