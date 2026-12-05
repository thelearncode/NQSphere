import "server-only";
import { createClient } from "@/lib/supabase/server";
import { columnChoiceOf, type ColumnChoice } from "@/lib/list/column-choice";

// Which columns each person shows in a list that has Export and Print (the reports; Irene, 05/12/2026: "la configuración
// de las columnas que se ven en el report… sería igual con cada report"). One "Show" tick per column: what is shown is
// what is printed; Export to Excel always takes every column. The order too (lib/list/column-choice.ts). Saved per person (table list_columns), so it follows her
// on any computer. Only what she changed is kept: a column she never touched keeps the report's own choice.

/** What this person chose for this list; null if nothing (or the table is not there yet). */
export async function readColumnChoice(listKey: string): Promise<ColumnChoice | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("list_columns").select("choice").eq("list_key", listKey).maybeSingle();
  if (error || !data) return null;
  return columnChoiceOf(data.choice);
}
