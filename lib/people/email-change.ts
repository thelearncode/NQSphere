import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { emailLayout } from "@/lib/email/layout";
import { sendEmail } from "@/lib/email/resend";

// Changing the email of a person (Irene, 19/12/2026: "es muy habitual que la gente cambie de email"; docs/base-the-team.md,
// "Cambiar el email"). The email is also the login, so it changes in two places at once: the login (Supabase Auth) and the
// copy in the file (app_users.email; for an adult of a child, also contacts.email).
//   - Nobody has ever entered with this login: it is changed straight away, and the invitation is sent again.
//   - Someone who has entered: a link goes to the NEW address and the change only counts when it is opened. Until then the
//     old email keeps working. So nobody can take over an account by changing its email: it takes the new inbox.
// The pending changes live in public.email_changes, which only the server reads (service key). The link carries a long
// random token; only its hash is stored. This file is not a server action: the actions are in email-actions.ts.

const HOURS = 24;
export const EXPIRES_MS = HOURS * 60 * 60 * 1000;
export const TOKEN_PATTERN = /^[A-Za-z0-9_-]{40,64}$/;

export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
export const newToken = () => randomBytes(32).toString("base64url");

const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/+$/, "");
export const confirmLink = (token: string) => `${siteUrl()}/auth/email-change?token=${token}`;

export type LoginPerson = {
  id: string;
  email: string;
  fullName: string;
  status: string;
  serviceId: string | null;
  /** The name the emails come from: the service, or NQSphere for a person of the platform. */
  from: string;
  /** Has someone entered with this login? */
  entered: boolean;
};

/** The person and their login, read with the service key (the caller has already checked who may touch them). */
export async function readLoginPerson(userId: string): Promise<LoginPerson | { error: string }> {
  const admin = createAdminClient();
  const [row, login] = await Promise.all([
    admin.from("app_users").select("id, email, full_name, status, service_id").eq("id", userId).maybeSingle(),
    admin.auth.admin.getUserById(userId),
  ]);
  if (row.error) return { error: `Could not read the person: ${row.error.message}` };
  if (!row.data) return { error: "Person not found." };
  if (login.error || !login.data.user) return { error: `The login of this person was not found${login.error ? `: ${login.error.message}` : "."}` };
  const r = row.data;
  const service = r.service_id ? await admin.from("services").select("name").eq("id", r.service_id).maybeSingle() : null;
  return {
    id: r.id as string,
    email: r.email as string,
    fullName: r.full_name as string,
    status: r.status as string,
    serviceId: (r.service_id as string | null) ?? null,
    from: (service?.data?.name as string | undefined) ?? "NQSphere",
    entered: Boolean(login.data.user.last_sign_in_at || login.data.user.email_confirmed_at),
  };
}

/** Is the email used by another person? (Emails are unique across all the services.) */
export async function emailTaken(email: string, exceptUserId: string): Promise<boolean> {
  const { data } = await createAdminClient()
    .from("app_users")
    .select("id")
    .eq("email", email)
    .neq("id", exceptUserId)
    .maybeSingle();
  return Boolean(data);
}

/**
 * Writes the new email in the login and in the copies in the file. If a copy fails, the login goes back to the old email
 * so the two never differ. `confirmed`: the login is confirmed (the new address was proved by opening the link).
 */
export async function applyEmail(
  person: Pick<LoginPerson, "id" | "email">,
  email: string,
  confirmed: boolean,
): Promise<{ error: string } | null> {
  const admin = createAdminClient();
  const login = await admin.auth.admin.updateUserById(person.id, confirmed ? { email, email_confirm: true } : { email });
  if (login.error) {
    return { error: /already|registered|exists/i.test(login.error.message) ? "This email already has a login." : `The login could not be changed: ${login.error.message}` };
  }
  const back = async () => {
    await admin.auth.admin.updateUserById(person.id, confirmed ? { email: person.email, email_confirm: true } : { email: person.email });
    await admin.from("app_users").update({ email: person.email }).eq("id", person.id);
  };
  const file = await admin.from("app_users").update({ email }).eq("id", person.id);
  if (file.error) {
    await back();
    return { error: `The email could not be saved: ${file.error.message}` };
  }
  // An adult of the children (a parent) also has the email in the person (contacts) and in the Parent Registration Form,
  // which is where it is written (the database copies it from the form): the three change together.
  const contact = await admin.from("contacts").select("id").eq("user_id", person.id).maybeSingle();
  if (contact.error) {
    await back();
    return { error: `The email could not be saved: ${contact.error.message}` };
  }
  if (contact.data) {
    const form = await admin.from("contact_forms").select("answers").eq("contact_id", contact.data.id).maybeSingle();
    const answers = form.data?.answers && typeof form.data.answers === "object" ? (form.data.answers as Record<string, unknown>) : null;
    const saved = answers
      ? await admin.from("contact_forms").update({ answers: { ...answers, email } }).eq("contact_id", contact.data.id)
      : null;
    const person2 = await admin.from("contacts").update({ email }).eq("id", contact.data.id);
    const problem = form.error ?? saved?.error ?? person2.error;
    if (problem) {
      await back();
      return { error: `The email could not be saved: ${problem.message}` };
    }
  }
  return null;
}

const firstName = (name: string) => name.trim().split(/\s+/)[0] || name;

/** The email to the NEW address with the link that makes the change count. */
export async function sendConfirmation(person: LoginPerson, email: string, token: string): Promise<{ error: string } | null> {
  const { html, text } = emailLayout({
    from: person.from,
    title: "Confirm your new email",
    paragraphs: [
      `Hi ${firstName(person.fullName)},`,
      "A change was requested so that this address is the email you use to log in to NQSphere. It only changes when you confirm it.",
      "If you were not expecting this, ignore this email: nothing changes.",
    ],
    button: { label: "Confirm my new email", href: confirmLink(token) },
    note: `The link works for ${HOURS} hours.`,
  });
  const sent = await sendEmail({ to: email, subject: "Confirm your new NQSphere email", text, html });
  return sent.ok ? null : { error: sent.error };
}

/** The notice to the OLD address, so a change nobody asked for does not go unseen. A failure is only logged. */
export async function noticeOldAddress(person: LoginPerson, oldEmail: string, newEmail: string): Promise<void> {
  const { html, text } = emailLayout({
    from: person.from,
    title: "Your NQSphere email was changed",
    paragraphs: [
      `Hi ${firstName(person.fullName)},`,
      `The email you use to log in to NQSphere is now ${newEmail}.`,
      "If this was not you, tell your service admin straight away.",
    ],
  });
  const sent = await sendEmail({ to: oldEmail, subject: "Your NQSphere email was changed", text, html });
  if (!sent.ok) console.error(`The notice of an email change could not be sent: ${sent.error}`);
}

export type PendingChange =
  | { state: "ok"; id: string; userId: string; newEmail: string; name: string }
  | { state: "used" | "expired" | "missing" };

/** What a link says, without using it (the page shows it before asking to confirm). */
export async function readPendingChange(token: string): Promise<PendingChange> {
  if (!TOKEN_PATTERN.test(token)) return { state: "missing" };
  const admin = createAdminClient();
  const { data } = await admin
    .from("email_changes")
    .select("id, user_id, new_email, expires_at, used_at, app_users!email_changes_user_id_fkey(full_name)")
    .eq("token_hash", hashToken(token))
    .maybeSingle();
  if (!data) return { state: "missing" };
  const row = data as unknown as {
    id: string;
    user_id: string;
    new_email: string;
    expires_at: string;
    used_at: string | null;
    app_users: { full_name: string } | null;
  };
  if (row.used_at) return { state: "used" };
  if (new Date(row.expires_at).getTime() < Date.now()) return { state: "expired" };
  return { state: "ok", id: row.id, userId: row.user_id, newEmail: row.new_email, name: row.app_users?.full_name ?? "" };
}
