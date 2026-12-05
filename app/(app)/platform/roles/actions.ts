"use server";

import { refresh } from "next/cache";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth } from "@/lib/auth/current-user";
import { lockedCodes } from "@/lib/auth/locked";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, type ActionResult } from "@/lib/action-result";

// Roles are bundles of codes (Irene, 04/12/2026). Everything is written with the session of who changes it: RLS checks
// PLATFORM.AUTHORIZATIONS.MANAGE and the triggers write the history with their name.

const CODE_PATTERN = /^[A-Z][A-Z0-9_]*$/;

export async function createRole(input: {
  code: string;
  name: string;
  scope: string;
  description: string;
}): Promise<ActionResult> {
  await requireAuth(AUTH.PLATFORM_AUTHORIZATIONS_MANAGE);
  const code = input.code.trim().toUpperCase().replace(/[\s-]+/g, "_");
  const name = input.name.trim();
  if (!CODE_PATTERN.test(code)) return fail("The code uses capital letters, numbers and _ (for example SENIOR_EDUCATOR).");
  if (!name) return fail("Enter the name.");
  if (input.scope !== "service" && input.scope !== "platform") return fail("Choose who the role is for.");

  const supabase = await createClient();
  const { data: last } = await supabase.from("roles").select("sort_order").order("sort_order", { ascending: false }).limit(1);
  const { error } = await supabase.from("roles").insert({
    code,
    name,
    scope: input.scope,
    description: input.description.trim() || null,
    sort_order: (last?.[0]?.sort_order ?? 0) + 1,
  });
  if (error) return fail(error.code === "23505" ? "There is already a role with this code." : error.message);
  refresh();
  return ok(code);
}

/** Name, description and the codes of a role, saved together. Only the codes that changed are written. */
export async function saveRole(input: {
  code: string;
  name: string;
  description: string;
  codes: string[];
}): Promise<ActionResult> {
  await requireAuth(AUTH.PLATFORM_AUTHORIZATIONS_MANAGE);
  const name = input.name.trim();
  if (!name) return fail("Enter the name.");

  const supabase = await createClient();
  const [role, current, catalogue] = await Promise.all([
    supabase.from("roles").select("code, scope").eq("code", input.code).maybeSingle(),
    supabase.from("role_authorizations").select("authorization_code").eq("role_code", input.code),
    supabase.from("authorizations").select("code, scope"),
  ]);
  if (role.error || !role.data) return fail("Role not found.");
  if (current.error || catalogue.error) return fail("Could not read the role.");

  // Only codes of the catalogue and of the same scope as the role (a service role can't get platform codes).
  const scope = role.data.scope;
  const allowed = new Set((catalogue.data ?? []).filter((c) => c.scope === scope).map((c) => c.code));
  const wanted = new Set(input.codes.filter((c) => allowed.has(c)));
  for (const c of lockedCodes(input.code)) wanted.add(c);
  const had = new Set((current.data ?? []).map((r) => r.authorization_code));
  const toAdd = [...wanted].filter((c) => !had.has(c));
  const toRemove = [...had].filter((c) => !wanted.has(c));

  const updated = await supabase
    .from("roles")
    .update({ name, description: input.description.trim() || null })
    .eq("code", input.code);
  if (updated.error) return fail(`Could not save the role: ${updated.error.message}`);
  if (toRemove.length > 0) {
    const { error } = await supabase
      .from("role_authorizations")
      .delete()
      .eq("role_code", input.code)
      .in("authorization_code", toRemove);
    if (error) return fail(`Could not remove codes: ${error.message}`);
  }
  if (toAdd.length > 0) {
    const { error } = await supabase
      .from("role_authorizations")
      .insert(toAdd.map((c) => ({ role_code: input.code, authorization_code: c })));
    if (error) return fail(`Could not add codes: ${error.message}`);
  }

  refresh();
  const changes = toAdd.length + toRemove.length;
  return ok(changes === 0 ? "Saved." : `Saved: ${toAdd.length} added, ${toRemove.length} removed.`);
}

/** Only a role nobody has. */
export async function deleteRole(code: string): Promise<ActionResult> {
  await requireAuth(AUTH.PLATFORM_AUTHORIZATIONS_MANAGE);
  if (code === "MASTER_ADMIN") return fail("The Master Admin role can't be deleted.");
  const supabase = await createClient();
  const { count, error: countError } = await supabase
    .from("user_roles")
    .select("user_id", { count: "exact", head: true })
    .eq("role_code", code);
  if (countError) return fail(countError.message);
  if ((count ?? 0) > 0) return fail("Some people have this role. Take it away from them first.");
  const { error } = await supabase.from("roles").delete().eq("code", code);
  if (error) return fail(`Could not delete the role: ${error.message}`);
  refresh();
  return ok("Role deleted.");
}
