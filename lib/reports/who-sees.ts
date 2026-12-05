import "server-only";
import { createClient } from "@/lib/supabase/server";

/**
 * For the column "Who can see it" of Reports: the names of the roles of a service that have each of these codes, in the
 * order of the roles. Read with the person's session (any person logged in can read the roles and their codes). People
 * who get a code one by one (an exception) are not counted here.
 */
export async function rolesWithCodes(codes: string[]): Promise<Map<string, string[]>> {
  const result = new Map<string, string[]>(codes.map((c) => [c, []]));
  if (codes.length === 0) return result;
  const supabase = await createClient();
  const [links, roles] = await Promise.all([
    supabase.from("role_authorizations").select("role_code, authorization_code").in("authorization_code", codes),
    supabase.from("roles").select("code, name").eq("scope", "service").order("sort_order"),
  ]);
  if (links.error) throw new Error(`Could not read who can see the reports: ${links.error.message}`);
  if (roles.error) throw new Error(`Could not read the roles: ${roles.error.message}`);
  for (const role of roles.data) {
    for (const l of links.data) if (l.role_code === role.code) result.get(l.authorization_code)?.push(role.name);
  }
  return result;
}
