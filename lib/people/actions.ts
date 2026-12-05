"use server";

import { refresh } from "next/cache";
import { AUTH } from "@/lib/auth/codes";
import { getCurrentUser, requireAuth } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { fail, formText as text, ok, type ActionResult } from "@/lib/action-result";
import { peopleManager, reaches, rolesManager, type PeopleManager } from "@/lib/people/access";
import { isTeamRole } from "@/lib/people/types";

// The actions on people, the same for Platform -> Users (Irene) and Master Data -> The Team (a service): who may do
// what is in lib/people/access.ts. New people enter by email invitation (Irene, 04/12/2026): Supabase sends the email
// (through Resend), the person opens the link, sets a password and becomes active (app/auth/confirm). Until then they
// are "invited" and have no codes.

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const NOT_ALLOWED = "You can't do this.";

function emailProblem(message: string) {
  if (/rate limit/i.test(message)) return "Too many emails sent in a short time. Wait a few minutes and try again.";
  if (/not authorized/i.test(message)) {
    return "Supabase did not send the email: the email settings (SMTP with Resend) are not set up yet.";
  }
  if (/already been registered/i.test(message)) return "This email already has a login.";
  return `The invitation could not be sent: ${message}`;
}

/** The person, read with the session of who acts (RLS), only if this manager can reach them. */
async function personFor(manager: PeopleManager, userId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("app_users")
    .select("id, email, status, service_id")
    .eq("id", userId)
    .maybeSingle();
  return data && reaches(manager, data.service_id) ? data : null;
}

async function notMyself(userId: string, action: string): Promise<ActionResult | null> {
  const me = await getCurrentUser();
  return me?.id === userId ? fail(`You can't ${action} on your own file.`) : null;
}

/**
 * Invite a person with one role. Platform: to any active service, any service role. Team: to their own service, a team
 * role. The rows are written with the session of who invites (RLS and the log of authorizations).
 */
export async function inviteUser(formData: FormData): Promise<ActionResult> {
  const manager = await peopleManager();
  if (!manager) return fail(NOT_ALLOWED);
  const { me } = manager;
  const fullName = text(formData, "fullName").replace(/\s+/g, " ");
  const email = text(formData, "email").toLowerCase();
  const serviceId = manager.scope === "team" ? manager.serviceId : text(formData, "serviceId");
  const roleCode = text(formData, "roleCode");

  if (!fullName) return fail("Enter the full name.");
  if (!EMAIL_PATTERN.test(email)) return fail("Enter a valid email.");
  if (!serviceId) return fail("Choose the service.");
  if (!roleCode) return fail("Choose the role.");

  const supabase = await createClient();
  const [service, role, existing] = await Promise.all([
    supabase.from("services").select("id").eq("id", serviceId).eq("status", "active").maybeSingle(),
    supabase.from("roles").select("code, scope").eq("code", roleCode).eq("scope", "service").maybeSingle(),
    supabase.from("app_users").select("id").eq("email", email).maybeSingle(),
  ]);
  if (service.error || !service.data) return fail("That service is not available.");
  if (role.error || !role.data) return fail("That role is not available.");
  if (manager.scope === "team" && !isTeamRole(role.data)) return fail("That role is not added from The Team.");
  if (existing.error) return fail(`Could not check the email: ${existing.error.message}`);
  if (existing.data) return fail("There is already a person with this email.");

  const admin = createAdminClient();
  const invited = await admin.auth.admin.inviteUserByEmail(email, { data: { full_name: fullName } });
  if (invited.error || !invited.data.user) return fail(emailProblem(invited.error?.message ?? "no user returned"));
  const id = invited.data.user.id;

  const profile = await supabase
    .from("app_users")
    .insert({ id, service_id: serviceId, email, full_name: fullName, status: "invited", created_by: me.id });
  const roleRow = profile.error
    ? null
    : await supabase.from("user_roles").insert({ user_id: id, role_code: roleCode, created_by: me.id });
  const saveError = profile.error ?? roleRow?.error;
  if (saveError) {
    // Undo, so the email can be invited again. The link already sent stops working. Deleting the login also deletes
    // the row of app_users (on delete cascade).
    await admin.auth.admin.deleteUser(id);
    return fail(`The person could not be saved: ${saveError.message}`);
  }

  refresh();
  return ok(`Invitation sent to ${email}.`);
}

/** Send the invitation email again to someone who has not opened it yet (the old link stops working). */
export async function resendInvitation(userId: string): Promise<ActionResult> {
  const manager = await peopleManager();
  if (!manager) return fail(NOT_ALLOWED);
  const person = await personFor(manager, userId);
  if (!person) return fail("Person not found.");
  if (person.status !== "invited") return fail("This person has already accepted the invitation.");

  const sent = await createAdminClient().auth.admin.inviteUserByEmail(person.email);
  if (sent.error) return fail(emailProblem(sent.error.message));
  // The clock of "Invitation not accepted" (To do) starts again.
  const supabase = await createClient();
  await supabase.from("app_users").update({ invited_at: new Date().toISOString() }).eq("id", userId);
  refresh();
  return ok(`Invitation sent again to ${person.email}.`);
}

/**
 * Name, phone and (platform only) service. The service only changes between services: a person of the platform stays
 * there. The team can't move anybody to another service.
 */
export async function updatePerson(
  userId: string,
  input: { fullName: string; phone: string; serviceId: string | null },
): Promise<ActionResult> {
  const manager = await peopleManager();
  if (!manager) return fail(NOT_ALLOWED);
  const fullName = input.fullName.trim().replace(/\s+/g, " ");
  if (!fullName) return fail("Enter the full name.");

  const person = await personFor(manager, userId);
  if (!person) return fail("Person not found.");
  const serviceId = manager.scope === "team" ? person.service_id : input.serviceId;
  if ((person.service_id === null) !== (serviceId === null)) {
    return fail("A person of the platform can't move to a service, or the other way round.");
  }
  const supabase = await createClient();
  if (serviceId && serviceId !== person.service_id) {
    const { data: service } = await supabase.from("services").select("id").eq("id", serviceId).eq("status", "active").maybeSingle();
    if (!service) return fail("That service is not available.");
  }
  const { error } = await supabase
    .from("app_users")
    .update({ full_name: fullName, phone: input.phone.trim() || null, service_id: serviceId })
    .eq("id", userId);
  if (error) return fail(`Could not save: ${error.message}`);
  refresh();
  return ok("Saved.");
}

/**
 * The roles of a person: only roles of their kind (service or platform); the team only team roles, and it keeps the
 * roles it can't give (a person who is also a parent stays a parent). Only the changes are written (history).
 */
export async function setUserRoles(userId: string, roleCodes: string[]): Promise<ActionResult> {
  const manager = await rolesManager();
  if (!manager) return fail(NOT_ALLOWED);
  const blocked = await notMyself(userId, "change the roles");
  if (blocked) return blocked;
  const person = await personFor(manager, userId);
  if (!person) return fail("Person not found.");

  const supabase = await createClient();
  const [roles, current] = await Promise.all([
    supabase.from("roles").select("code, scope"),
    supabase.from("user_roles").select("role_code").eq("user_id", userId),
  ]);
  if (roles.error) return fail(`Could not read the roles: ${roles.error.message}`);
  if (current.error) return fail(`Could not read the roles: ${current.error.message}`);
  const scope = person.service_id ? "service" : "platform";
  const allowed = new Set(
    roles.data.filter((r) => r.scope === scope && (manager.scope === "platform" || isTeamRole(r))).map((r) => r.code),
  );
  const had = new Set(current.data.map((r) => r.role_code));
  const wanted = new Set(roleCodes.filter((c) => allowed.has(c)));
  const toAdd = [...wanted].filter((c) => !had.has(c));
  const toRemove = [...had].filter((c) => allowed.has(c) && !wanted.has(c));

  if (toRemove.length > 0) {
    const { error } = await supabase.from("user_roles").delete().eq("user_id", userId).in("role_code", toRemove);
    if (error) return fail(lastAdmin(error) ?? `Could not remove roles: ${error.message}`);
  }
  if (toAdd.length > 0) {
    const { error } = await supabase
      .from("user_roles")
      .insert(toAdd.map((c) => ({ user_id: userId, role_code: c, created_by: manager.me.id })));
    if (error) return fail(`Could not add roles: ${error.message}`);
  }
  refresh();
  return ok("Roles saved.");
}

/** Give (grant) or take away (revoke) one code to one person, with optional dates and a reason. Platform only. */
export async function addException(
  userId: string,
  input: { code: string; effect: string; validFrom: string; validTo: string; reason: string },
): Promise<ActionResult> {
  const me = await requireAuth(AUTH.PLATFORM_AUTHORIZATIONS_MANAGE);
  const blocked = await notMyself(userId, "add exceptions");
  if (blocked) return blocked;
  if (!input.code) return fail("Choose the code.");
  if (input.effect !== "grant" && input.effect !== "revoke") return fail("Choose give or take away.");
  if (input.validFrom && !DATE_PATTERN.test(input.validFrom)) return fail("The start date is not valid.");
  if (input.validTo && !DATE_PATTERN.test(input.validTo)) return fail("The end date is not valid.");
  if (input.validFrom && input.validTo && input.validTo < input.validFrom) return fail("The end date is before the start.");

  const supabase = await createClient();
  const { error } = await supabase.from("user_authorization_exceptions").insert({
    user_id: userId,
    authorization_code: input.code,
    effect: input.effect,
    valid_from: input.validFrom || null,
    valid_to: input.validTo || null,
    reason: input.reason.trim() || null,
    created_by: me.id,
  });
  if (error) {
    return fail(error.code === "23505" ? "This person already has an exception for this code. Remove it first." : error.message);
  }
  refresh();
  return ok("Exception added.");
}

/** Platform only. */
export async function removeException(userId: string, exceptionId: number): Promise<ActionResult> {
  await requireAuth(AUTH.PLATFORM_AUTHORIZATIONS_MANAGE);
  const blocked = await notMyself(userId, "remove exceptions");
  if (blocked) return blocked;
  const supabase = await createClient();
  const { error } = await supabase
    .from("user_authorization_exceptions")
    .delete()
    .eq("id", exceptionId)
    .eq("user_id", userId);
  if (error) return fail(`Could not remove the exception: ${error.message}`);
  refresh();
  return ok("Exception removed.");
}

/**
 * The database does not let a service lose its last active Service Admin (trigger public.keep_one_service_admin; Irene,
 * 04/12/2026, docs/base-the-team.md, answer 7). Its message is already for the screen.
 */
function lastAdmin(error: { code?: string; message: string }): string | null {
  return error.code === "P0001" && error.message.startsWith("A service needs") ? error.message : null;
}

/** Archived: no codes and the login is blocked. Nothing is deleted. */
export async function archivePerson(userId: string): Promise<ActionResult> {
  const manager = await peopleManager();
  if (!manager) return fail(NOT_ALLOWED);
  const blocked = await notMyself(userId, "archive yourself");
  if (blocked) return blocked;
  if (!(await personFor(manager, userId))) return fail("Person not found.");

  const supabase = await createClient();
  const { data, error } = await supabase.from("app_users").update({ status: "archived" }).eq("id", userId).select("id");
  if (error) return fail(lastAdmin(error) ?? `Could not archive: ${error.message}`);
  if (!data?.length) return fail(NOT_ALLOWED);
  const ban = await createAdminClient().auth.admin.updateUserById(userId, { ban_duration: "876000h" });
  if (ban.error) return fail(`Archived, but the login could not be blocked: ${ban.error.message}`);
  refresh();
  return ok("Archived. They can't log in any more.");
}

/** Back to active (or to invited, if they never opened the invitation), and the login unblocked. */
export async function reactivatePerson(userId: string): Promise<ActionResult> {
  const manager = await peopleManager();
  if (!manager) return fail(NOT_ALLOWED);
  if (!(await personFor(manager, userId))) return fail("Person not found.");

  const admin = createAdminClient();
  const { data: login, error: readError } = await admin.auth.admin.getUserById(userId);
  if (readError || !login.user) return fail("The login of this person was not found.");
  const accepted = Boolean(login.user.last_sign_in_at || login.user.email_confirmed_at);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("app_users")
    .update({ status: accepted ? "active" : "invited" })
    .eq("id", userId)
    .select("id");
  if (error) return fail(`Could not reactivate: ${error.message}`);
  if (!data?.length) return fail(NOT_ALLOWED);
  const unban = await admin.auth.admin.updateUserById(userId, { ban_duration: "none" });
  if (unban.error) return fail(`Reactivated, but the login is still blocked: ${unban.error.message}`);
  refresh();
  return ok(accepted ? "Active again." : "Back to invited: send the invitation again so they can enter.");
}
