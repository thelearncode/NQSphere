"use server";

import { refresh } from "next/cache";
import { AUTH } from "@/lib/auth/codes";
import { getCurrentUser, requireAuth } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { fail, formText as text, ok, type ActionResult } from "@/lib/action-result";
import { peopleManager, reaches, rolesManager, type PeopleManager } from "@/lib/people/access";
import { createPerson } from "@/lib/people/create";
import { isTeamRole } from "@/lib/people/types";

// The actions on people, the same for Platform -> Users (Irene) and Master Data -> The Team (a service): who may do
// what is in lib/people/access.ts. New people enter by email invitation (Irene, 04/12/2026): Supabase sends the email
// (through Resend), the person opens the link, sets a password and becomes active (app/auth/confirm). Adding a person
// sends nothing (Irene, 18/12/2026): they are "not_invited" until sendInvitation, then "invited"; both have no codes.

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
 * Add a person with one role. It sends nothing (Irene, 18/12/2026: "si se envía ahora aún no ha dado tiempo a
 * configurar nada"): the person is "not_invited", with no codes, until sendInvitation. Platform: to any active service,
 * any service role. Team: to their own service, a team role. The rows are written with the session of who adds (RLS and
 * the log of authorizations).
 */
export async function addPerson(formData: FormData): Promise<ActionResult & { id?: string }> {
  const manager = await peopleManager();
  if (!manager) return fail(NOT_ALLOWED);
  const fullName = text(formData, "fullName").replace(/\s+/g, " ");
  const created = await createPerson(manager, {
    fullName,
    email: text(formData, "email"),
    serviceId: text(formData, "serviceId"),
    roleCode: text(formData, "roleCode"),
  });
  if ("error" in created) return fail(created.error);
  refresh();
  // The id is given back so the screen opens the file of the person to go on filling it (Irene, 19/12/2026).
  return { ...ok(`${fullName} added. Nothing has been sent: send the invitation when everything is ready.`), id: created.id };
}

/**
 * Send the invitation email: to someone not invited yet (the first time) or to someone who has not opened it (again;
 * the old link stops working). The person becomes "invited" and the clock of "Invitation not accepted" (To do) starts.
 */
export async function sendInvitation(userId: string): Promise<ActionResult> {
  const manager = await peopleManager();
  if (!manager) return fail(NOT_ALLOWED);
  const result = await invite(manager, userId, false);
  if ("error" in result) return fail(result.error);
  refresh();
  return ok(result.again ? `Invitation sent again to ${result.email}.` : `Invitation sent to ${result.email}.`);
}

/** Sends one invitation. `firstOnly`: only to someone not invited yet (the mass send never writes twice to anybody). */
async function invite(
  manager: PeopleManager,
  userId: string,
  firstOnly: boolean,
): Promise<{ email: string; again: boolean } | { error: string; skipped?: true }> {
  const person = await personFor(manager, userId);
  if (!person) return { error: "Person not found." };
  if (person.status !== "not_invited" && person.status !== "invited") {
    return {
      error: person.status === "active" ? "This person has already accepted the invitation." : "This person is archived.",
      skipped: true,
    };
  }
  if (firstOnly && person.status !== "not_invited") return { error: "Already invited.", skipped: true };

  const sent = await createAdminClient().auth.admin.inviteUserByEmail(person.email);
  if (sent.error) return { error: emailProblem(sent.error.message) };
  const supabase = await createClient();
  const { error } = await supabase
    .from("app_users")
    .update({ status: "invited", invited_at: new Date().toISOString() })
    .eq("id", userId);
  if (error) return { error: `The email was sent, but the status could not be saved: ${error.message}` };
  return { email: person.email, again: person.status === "invited" };
}

export type InviteMany = { sent: number; skipped: number; failed: { id: string; error: string }[]; stopped: string | null };

/**
 * "Send to all shown" (Irene, 19/12/2026): the invitation to several people who are not invited yet, a few at a time
 * (the screen calls it again until it is done). It stops at the first "too many emails" so nobody is half done: the
 * ones left stay "Not invited" and can be sent later.
 */
export async function sendInvitations(userIds: string[]): Promise<{ error: string } | InviteMany> {
  const manager = await peopleManager();
  if (!manager) return { error: NOT_ALLOWED };
  const ids = [...new Set(userIds)].slice(0, 10);
  const out: InviteMany = { sent: 0, skipped: 0, failed: [], stopped: null };
  for (const id of ids) {
    const result = await invite(manager, id, true);
    if ("email" in result) out.sent += 1;
    else if (result.skipped) out.skipped += 1;
    else if (/too many emails/i.test(result.error)) {
      out.stopped = result.error;
      break;
    } else out.failed.push({ id, error: result.error });
  }
  refresh();
  return out;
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

/**
 * Back to active, or if they never opened the invitation: to invited (an invitation was sent) or to not invited (it
 * never was), and the login unblocked.
 */
export async function reactivatePerson(userId: string): Promise<ActionResult> {
  const manager = await peopleManager();
  if (!manager) return fail(NOT_ALLOWED);
  if (!(await personFor(manager, userId))) return fail("Person not found.");

  const admin = createAdminClient();
  const { data: login, error: readError } = await admin.auth.admin.getUserById(userId);
  if (readError || !login.user) return fail("The login of this person was not found.");
  const accepted = Boolean(login.user.last_sign_in_at || login.user.email_confirmed_at);
  // Supabase sets invited_at on the login when an invitation email is sent; a login created by addPerson has none.
  const sentBefore = Boolean(login.user.invited_at);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("app_users")
    .update({ status: accepted ? "active" : sentBefore ? "invited" : "not_invited" })
    .eq("id", userId)
    .select("id");
  if (error) return fail(`Could not reactivate: ${error.message}`);
  if (!data?.length) return fail(NOT_ALLOWED);
  const unban = await admin.auth.admin.updateUserById(userId, { ban_duration: "none" });
  if (unban.error) return fail(`Reactivated, but the login is still blocked: ${unban.error.message}`);
  refresh();
  if (accepted) return ok("Active again.");
  return ok(sentBefore ? "Back to invited: send the invitation again so they can enter." : "Back to not invited: send the invitation so they can enter.");
}
