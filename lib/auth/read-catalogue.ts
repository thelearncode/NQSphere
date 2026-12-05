import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { CatalogueCode } from "@/lib/auth/catalogue";

/** Every code of the table `authorizations` (readable by any person logged in). */
export async function readCatalogue(): Promise<CatalogueCode[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("authorizations").select("code, description, scope, module_code");
  if (error) throw new Error(`Could not read the authorizations: ${error.message}`);
  return data.map((c) => ({
    code: c.code,
    description: c.description,
    scope: c.scope,
    moduleCode: c.module_code,
  }));
}
