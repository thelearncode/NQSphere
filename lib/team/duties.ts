import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { UUID } from "@/lib/team/types";

// Table team_duties (Irene, 21/12/2026, docs/base-the-team.md): one row per coordinator and kind of work, only when
// somebody said it: responsible = false means "her notices of this do not reach her To do". No row = responsible (so a
// new kind of work starts as Yes for everybody and nothing is lost).

/** The table is not there yet (the SQL of the chat is not run): everybody is responsible for everything. */
const NOT_SET_UP = new Set(["42P01", "PGRST205"]);

/** The kinds of work this person is NOT responsible for. Once per request. Read with the session: RLS gives the service. */
export const dutiesOff = cache(async (userId: string): Promise<Set<string>> => {
  if (!UUID.test(userId)) return new Set();
  const supabase = await createClient();
  const { data, error } = await supabase.from("team_duties").select("duty").eq("user_id", userId).eq("responsible", false);
  if (error) {
    if (NOT_SET_UP.has(error.code ?? "")) return new Set();
    throw new Error(`Could not read what the coordinator is responsible for: ${error.message}`);
  }
  return new Set((data ?? []).map((r) => r.duty as string));
});

/** Of these people, what each one is NOT responsible for (person id → kinds). People with no row are not in the map. */
export async function dutiesOffOf(userIds: string[]): Promise<Map<string, Set<string>>> {
  const map = new Map<string, Set<string>>();
  const ids = userIds.filter((id) => UUID.test(id));
  if (ids.length === 0) return map;
  const supabase = await createClient();
  const { data, error } = await supabase.from("team_duties").select("user_id, duty").in("user_id", ids).eq("responsible", false);
  if (error) {
    if (NOT_SET_UP.has(error.code ?? "")) return map;
    throw new Error(`Could not read what the coordinators are responsible for: ${error.message}`);
  }
  for (const r of data ?? []) {
    const set = map.get(r.user_id as string) ?? new Set<string>();
    set.add(r.duty as string);
    map.set(r.user_id as string, set);
  }
  return map;
}
