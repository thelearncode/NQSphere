"use server";

import { refresh } from "next/cache";
import { getCurrentUser } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { peopleManager, reaches } from "@/lib/people/access";
import { EMAIL_PATTERN } from "@/lib/people/create";
import {
  applyEmail,
  emailTaken,
  EXPIRES_MS,
  hashToken,
  newToken,
  noticeOldAddress,
  readLoginPerson,
  readPendingChange,
  sendConfirmation,
  TOKEN_PATTERN,
} from "@/lib/people/email-change";

// Changing the email of a person (Irene, 19/12/2026, docs/base-the-team.md "Cambiar el email"). One mechanism for the
// team, the parents and everybody's own profile; the rules are in lib/people/email-change.ts.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Who may change the email of this person: themself, the people manager that reaches them, or who edits their adult file. */
async function mayChange(userId: string, serviceId: string | null, contactId: string | null): Promise<boolean> {
  const me = await getCurrentUser();
  if (!me) return false;
  if (me.id === userId) return true;
  const manager = await peopleManager();
  if (manager && reaches(manager, serviceId)) return true;
  if (contactId) {
    const supabase = await createClient();
    const { data } = await supabase.rpc("contact_access", { p_contact: contactId });
    return data === "edit";
  }
  return false;
}

/**
 * Ask to change the email. `target` is the person of the app (`userId`) or, from Parents, the adult (`contactId`).
 * - Nobody has ever entered with the login: it changes now (and an invitation already sent goes again, to the new address).
 * - Someone has entered: a link goes to the NEW address and nothing changes until it is opened.
 */
export async function requestEmailChange(
  target: { userId: string } | { contactId: string },
  newEmail: string,
): Promise<ActionResult> {
  const email = newEmail.trim().toLowerCase();
  if (!EMAIL_PATTERN.test(email)) return fail("Enter a valid email.");

  let userId: string;
  let contactId: string | null = null;
  if ("contactId" in target) {
    if (!UUID.test(target.contactId)) return fail("Person not found.");
    const { data } = await createAdminClient().from("contacts").select("user_id").eq("id", target.contactId).maybeSingle();
    if (!data?.user_id) return fail("This person is not in the app: change the email in the Parent Registration Form.");
    userId = data.user_id as string;
    contactId = target.contactId;
  } else {
    if (!UUID.test(target.userId)) return fail("Person not found.");
    userId = target.userId;
  }

  const person = await readLoginPerson(userId);
  if ("error" in person) return fail(person.error);
  if (!(await mayChange(userId, person.serviceId, contactId))) return fail("You can't do this.");
  if (person.status === "archived") return fail("This person is archived: make them active first.");
  if (email === person.email.toLowerCase()) return fail("This is already their email.");
  if (await emailTaken(email, userId)) return fail("There is already a person with this email.");

  const admin = createAdminClient();

  // Never entered: nothing to protect, so it changes now.
  if (!person.entered) {
    const changed = await applyEmail(person, email, false);
    if (changed) return fail(changed.error);
    // An invitation was already sent to the old address: it goes again to the new one (the old link stops working).
    if (person.status === "invited") {
      const sent = await admin.auth.admin.inviteUserByEmail(email);
      if (sent.error) {
        refresh();
        return fail(`The email was changed, but the invitation could not be sent: ${sent.error.message}`);
      }
      await admin.from("app_users").update({ invited_at: new Date().toISOString() }).eq("id", userId);
      refresh();
      return ok(`Email changed. Invitation sent again to ${email}.`);
    }
    refresh();
    return ok("Email changed.");
  }

  // Has entered: the link goes to the new address. A newer request cancels the older ones.
  const me = await getCurrentUser();
  const token = newToken();
  await admin.from("email_changes").delete().eq("user_id", userId).is("used_at", null);
  const saved = await admin.from("email_changes").insert({
    user_id: userId,
    new_email: email,
    token_hash: hashToken(token),
    requested_by: me?.id ?? null,
    expires_at: new Date(Date.now() + EXPIRES_MS).toISOString(),
  });
  if (saved.error) return fail(`Could not save the change: ${saved.error.message}`);
  const sent = await sendConfirmation(person, email, token);
  if (sent) {
    await admin.from("email_changes").delete().eq("token_hash", hashToken(token));
    return fail(`The confirmation email could not be sent: ${sent.error}`);
  }
  return ok(`A confirmation link was sent to ${email}. The email changes when it is opened; until then ${person.email} still works.`);
}

/**
 * The person opens the link and confirms. No login is needed: the link only reached the new inbox. Used once.
 * The old address gets a notice.
 */
export async function confirmEmailChange(token: string): Promise<ActionResult> {
  if (!TOKEN_PATTERN.test(token)) return fail("This link is not valid.");
  const pending = await readPendingChange(token);
  if (pending.state === "used") return fail("This link was already used.");
  if (pending.state === "expired") return fail("This link has expired. Ask for a new one.");
  if (pending.state !== "ok") return fail("This link is not valid.");

  const person = await readLoginPerson(pending.userId);
  if ("error" in person) return fail(person.error);
  if (await emailTaken(pending.newEmail, pending.userId)) return fail("Another person has this email now.");

  // Used first (only one try can take it), then applied; if applying fails, it is free again.
  const admin = createAdminClient();
  const taken = await admin
    .from("email_changes")
    .update({ used_at: new Date().toISOString() })
    .eq("id", pending.id)
    .is("used_at", null)
    .select("id");
  if (taken.error || !taken.data?.length) return fail("This link was already used.");

  const changed = await applyEmail(person, pending.newEmail, true);
  if (changed) {
    await admin.from("email_changes").update({ used_at: null }).eq("id", pending.id);
    return fail(changed.error);
  }
  await noticeOldAddress(person, person.email, pending.newEmail);
  return ok("Your email has been changed. Log in with your new email.");
}
