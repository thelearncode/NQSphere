import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { CurrentUser } from "@/lib/auth/current-user";
import type { MenuSource } from "@/lib/menu/sources";
import type { TodoItem } from "@/lib/todo/types";

/** What a provider gets: the person (set up in the app), a Supabase client with their session (RLS) and their today. */
export type TodoContext = {
  user: CurrentUser & { profile: NonNullable<CurrentUser["profile"]> };
  supabase: SupabaseClient;
  /** YYYY-MM-DD in the person's time zone. */
  today: string;
  timeZone: string;
};

/**
 * The To do of one menu entry. A module adds one when it has things to do, and lists it in lib/todo/providers.ts.
 * It only runs for people who can open its entry (the entry's code, which already means the module is contracted), so
 * it does not check that again. It reads with the person's session: RLS decides what they see.
 * `needs`: a code needed besides the entry's (an action: e.g. only who can manage the team sees its invitations).
 */
export type TodoProvider = MenuSource<TodoItem>;
