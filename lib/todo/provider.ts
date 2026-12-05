import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AuthCode } from "@/lib/auth/codes";
import type { CurrentUser } from "@/lib/auth/current-user";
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
 */
export type TodoProvider = {
  /** Unique, short: the start of every row id. */
  key: string;
  /** The menu entry it belongs to (lib/menu/definition.ts): its code, label, icon and number in the menu. */
  entryKey: string;
  /** A code needed besides the entry's (an action: e.g. only who can manage the team sees its invitations). */
  needs?: AuthCode;
  load: (ctx: TodoContext) => Promise<TodoItem[]>;
};
