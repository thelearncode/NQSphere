import "server-only";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { type PeopleManager } from "@/lib/people/access";
import { isTeamRole } from "@/lib/people/types";

// Adding one person, without sending anything (Irene, 18/12/2026): used by "Add person" (lib/people/actions.ts) and by
// the bulk upload (lib/people/import-actions.ts). Not a server action: it trusts that the caller has checked who
// acts (peopleManager) and it is never reachable from the browser.

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function loginProblem(message: string) {
  if (/already been registered|already registered/i.test(message)) return "This email already has a login.";
  return `The person could not be added: ${message}`;
}

export type NewPerson = {
  fullName: string;
  email: string;
  /** Ignored for a team manager: the person always goes to their own service. */
  serviceId: string;
  roleCode: string;
  phone?: string | null;
};

/**
 * Checks the service, the role and that the email is free; creates the login (unconfirmed, no email) and the rows of
 * app_users (not_invited) and user_roles, with the session of who adds (RLS and the log of authorizations). If a row
 * fails, the login is deleted again so the email can be added again.
 */
export async function createPerson(manager: PeopleManager, input: NewPerson): Promise<{ id: string } | { error: string }> {
  const { me } = manager;
  const serviceId = manager.scope === "team" ? manager.serviceId : input.serviceId;
  const email = input.email.toLowerCase();
  if (!input.fullName) return { error: "Enter the full name." };
  if (!EMAIL_PATTERN.test(email)) return { error: "Enter a valid email." };
  if (!serviceId) return { error: "Choose the service." };
  if (!input.roleCode) return { error: "Choose the role." };

  const supabase = await createClient();
  const [service, role, existing] = await Promise.all([
    supabase.from("services").select("id").eq("id", serviceId).eq("status", "active").maybeSingle(),
    supabase.from("roles").select("code, scope").eq("code", input.roleCode).eq("scope", "service").maybeSingle(),
    supabase.from("app_users").select("id").eq("email", email).maybeSingle(),
  ]);
  if (service.error || !service.data) return { error: "That service is not available." };
  if (role.error || !role.data) return { error: "That role is not available." };
  if (manager.scope === "team" && !isTeamRole(role.data)) return { error: "That role is not added from The Team." };
  if (existing.error) return { error: `Could not check the email: ${existing.error.message}` };
  if (existing.data) return { error: "There is already a person with this email." };

  // The login is created now, unconfirmed and with no email sent: app_users.id is the id of the login. sendInvitation
  // sends the email later, to this same login (Supabase invites an unconfirmed login again, as Resend invitation does).
  const admin = createAdminClient();
  const created = await admin.auth.admin.createUser({
    email,
    email_confirm: false,
    user_metadata: { full_name: input.fullName },
  });
  if (created.error || !created.data.user) return { error: loginProblem(created.error?.message ?? "no user returned") };
  const id = created.data.user.id;

  const profile = await supabase.from("app_users").insert({
    id,
    service_id: serviceId,
    email,
    full_name: input.fullName,
    phone: input.phone || null,
    status: "not_invited",
    invited_at: null,
    created_by: me.id,
  });
  const roleRow = profile.error
    ? null
    : await supabase.from("user_roles").insert({ user_id: id, role_code: input.roleCode, created_by: me.id });
  const saveError = profile.error ?? roleRow?.error;
  if (saveError) {
    // Undo, so the email can be added again. Deleting the login also deletes the row of app_users (on delete cascade).
    await admin.auth.admin.deleteUser(id);
    return { error: `The person could not be saved: ${saveError.message}` };
  }
  return { id };
}
