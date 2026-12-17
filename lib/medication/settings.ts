import "server-only";
import { isMissing } from "@/lib/medication/read";
import { createClient } from "@/lib/supabase/server";

// What the service itself decides about Medication (the wheel next to the title; Irene, 16/12/2026: "quiero que el admin
// del servicio lo decida para todo el servicio"). Today: whether a verbal authorisation in an emergency is accepted.
// Not accepted until the Service Admin turns it on.

export type MedicationSettings = { allowVerbal: boolean };

export async function readSettings(): Promise<MedicationSettings> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("medication_settings").select("allow_verbal").maybeSingle();
  if (error) {
    if (isMissing(error)) return { allowVerbal: false };
    throw new Error(`Could not read the settings: ${error.message}`);
  }
  return { allowVerbal: data?.allow_verbal === true };
}
