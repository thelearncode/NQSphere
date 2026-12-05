"use server";

import { getCurrentUser } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { columnChoiceOf, type ColumnChoice } from "@/lib/list/column-choice";

// Saves the columns a person shows in a list (lib/list/columns.ts). RLS: each person only her own rows.

const KEY = /^[a-z0-9:_-]{1,80}$/;
const COLUMN = /^[A-Za-z0-9_-]{1,80}$/;

/** choice null = back to the usual columns (her row is deleted). */
export async function saveColumnChoice(listKey: string, choice: ColumnChoice | null): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!me) return fail("Sign in again.");
  if (!KEY.test(listKey)) return fail("Unknown list.");
  const supabase = await createClient();
  if (choice === null) {
    const { error } = await supabase.from("list_columns").delete().eq("user_id", me.id).eq("list_key", listKey);
    return error ? fail(`Could not save: ${error.message}`) : ok("Back to the usual columns.");
  }
  const given = columnChoiceOf(choice);
  const clean: ColumnChoice = {
    show: Object.fromEntries(Object.entries(given.show).filter(([k]) => COLUMN.test(k)).slice(0, 200)),
    order: given.order.filter((k) => COLUMN.test(k)).slice(0, 200),
  };
  const { error } = await supabase
    .from("list_columns")
    .upsert({ user_id: me.id, list_key: listKey, choice: clean, updated_at: new Date().toISOString() });
  return error ? fail(`Could not save: ${error.message}`) : ok("Columns saved.");
}
