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
/** Another person whose To do is shown (an educator, in her file: lib/todo/person.ts). */
export type TodoPerson = { id: string; name: string };

/**
 * How the To do of a menu is read for ANOTHER person (an educator seen by her coordinators in Follow-up; Irene,
 * 21/12/2026: "todo lo que tenga en su to do"). Every provider that is the person's OWN to do says which:
 *  - "as-her": its load() already reads by the id of the person (user.id) and RLS lets her coordinator read it: it runs
 *    with her as the user. `href` turns the screens of the person ("/people/my-training") into the ones of her file.
 *  - "own": it needs its own way to read for her (`load`), because the module decides the role with the session.
 *  - "private": it is hers alone and nobody else sees it (appointments of her calendar).
 *  - "elsewhere": Follow-up already shows it by another way (the to dos the coordinators set).
 *  - "not-yet": her own to do that is not connected yet: Follow-up says so, so nothing is hidden by accident.
 * A provider with none of these is something of the team (a coordinator's, the manager's): it is not hers.
 * A new module with a To do of the person MUST set one (docs/base-notas-educadora.md): Care and Safety included.
 */
export type ForPerson =
  | { how: "as-her"; href?: (item: TodoItem, person: TodoPerson) => string }
  | { how: "own"; load: (ctx: TodoContext, person: TodoPerson) => Promise<TodoItem[]> }
  | { how: "private" }
  | { how: "elsewhere" }
  | { how: "not-yet" };

/**
 * `watches`: the provider can give rows with `scope: "watch"` (what others have to do and the person only follows, in the
 * Service overview). It tells who follows the service even when nothing is wrong now ("Everything is in order").
 */
export type TodoProvider = MenuSource<TodoItem> & { forPerson?: ForPerson; watches?: boolean };
