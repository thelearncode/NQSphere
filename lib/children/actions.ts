"use server";

import { refresh } from "next/cache";
import { AUTH } from "@/lib/auth/codes";
import { getCurrentUser, hasAuth } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { storedAnswers } from "@/lib/forms/read";
import { FILES_BUCKET, type FileAnswer } from "@/lib/forms/types";
import { DAY_KEYS, NEEDS, RELATIONSHIPS, TICKS, type ChildLink, type NeedKey } from "@/lib/children/types";
import { archivePlansOfNeed } from "@/lib/care-plans/need";

// What changes children and their adults (docs/base-ninos-padres.md). The database checks who may do each thing
// (RLS and the functions add_child, add_child_contact, child_leaving, link_contact_login): the checks here are only
// to give a clear message first.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{2}:\d{2}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** A message of the database (raise exception) as it is; RLS refusals in plain words. */
function dbProblem(error: { code?: string; message: string }, what: string): ActionResult {
  if (error.code === "42501") return fail("You can't change this.");
  if (error.code === "P0001") return fail(error.message);
  return fail(`Could not ${what}: ${error.message}`);
}

const cleanDays = (days: unknown): string[] =>
  Array.isArray(days) ? DAY_KEYS.filter((d) => days.includes(d)) : [];

// ---------------------------------------------------------------- Children

export type NewChild = {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  educatorId: string;
  days: string[];
  startsOn: string;
};

/** Add a child: the child, its form and its first row of Cared for by, together (public.add_child). */
export async function addChild(input: NewChild): Promise<ActionResult & { id?: string }> {
  const me = await getCurrentUser();
  if (!me?.service || !hasAuth(me, AUTH.MASTER_DATA_CHILDREN)) return fail("You can't add children.");
  if (!input.firstName.trim() || !input.lastName.trim()) return fail("Enter the first and the last name.");
  if (!DATE.test(input.dateOfBirth)) return fail("Enter the date of birth.");
  if (!UUID.test(input.educatorId)) return fail("Choose the educator.");
  const days = cleanDays(input.days);
  if (days.length === 0) return fail("Choose the days.");
  if (!DATE.test(input.startsOn)) return fail("Enter the first day.");

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("add_child", {
    p_first_name: input.firstName.trim(),
    p_last_name: input.lastName.trim(),
    p_date_of_birth: input.dateOfBirth,
    p_educator: input.educatorId,
    p_days: days,
    p_starts_on: input.startsOn,
  });
  if (error) return dbProblem(error, "add the child");
  refresh();
  return { ok: "Child added.", id: data as string };
}

/** Delete a child added by mistake, with the files of its form. Only the Service Admin (a child that leaves stays). */
export async function deleteChild(childId: string): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!me?.service || !hasAuth(me, AUTH.MASTER_DATA_CHILDREN_MANAGE)) return fail("You can't delete children.");
  if (!UUID.test(childId)) return fail("Child not found.");
  const supabase = await createClient();
  const form = await supabase.from("child_forms").select("answers").eq("child_id", childId).maybeSingle();
  const { error, count } = await supabase.from("children").delete({ count: "exact" }).eq("id", childId);
  if (error) return dbProblem(error, "delete the child");
  if (!count) return fail("Child not found.");
  const answers = storedAnswers(form.data?.answers);
  const paths = Object.values(answers)
    .flatMap((v) => (Array.isArray(v) ? (v as FileAnswer[]) : []))
    .map((f) => f?.path)
    .filter((p): p is string => typeof p === "string" && p.startsWith(`${me.service!.id}/`));
  if (paths.length) await createAdminClient().storage.from(FILES_BUCKET).remove(paths);
  return ok("Child deleted.");
}

export type CareInput = {
  educatorId: string;
  days: string[];
  startTime: string;
  endTime: string;
  startsOn: string;
  endsOn: string;
};

/** Add (rowId null) or change a row of Cared for by. A coordinator only for her educators (RLS). */
export async function saveCare(childId: string, rowId: string | null, input: CareInput): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!me?.service) return fail("You can't do this.");
  if (!UUID.test(childId) || (rowId !== null && !UUID.test(rowId))) return fail("Child not found.");
  if (!UUID.test(input.educatorId)) return fail("Choose the educator.");
  const days = cleanDays(input.days);
  if (days.length === 0) return fail("Choose the days.");
  if (!DATE.test(input.startsOn)) return fail("Enter the date it starts.");
  if (input.endsOn && !DATE.test(input.endsOn)) return fail("Enter a valid last day, or leave it empty.");
  if (input.endsOn && input.endsOn < input.startsOn) return fail("The last day is before the first day.");
  if ((input.startTime && !TIME.test(input.startTime)) || (input.endTime && !TIME.test(input.endTime))) {
    return fail("Enter the hours as 07:30.");
  }
  if (input.startTime && input.endTime && input.endTime <= input.startTime) return fail("The hours end before they start.");

  const row = {
    educator_id: input.educatorId,
    days,
    start_time: input.startTime || null,
    end_time: input.endTime || null,
    starts_on: input.startsOn,
    ends_on: input.endsOn || null,
    updated_at: new Date().toISOString(),
    updated_by: me.id,
  };
  const supabase = await createClient();
  const saved = rowId
    ? await supabase.from("child_care").update(row, { count: "exact" }).eq("id", rowId).eq("child_id", childId)
    : await supabase
        .from("child_care")
        .insert({ ...row, child_id: childId, service_id: me.service.id, created_by: me.id }, { count: "exact" });
  if (saved.error) return dbProblem(saved.error, "save");
  if (!saved.count) return fail("You can't change this row.");
  refresh();
  return ok("Saved.");
}

export async function deleteCare(childId: string, rowId: string): Promise<ActionResult> {
  if (!UUID.test(childId) || !UUID.test(rowId)) return fail("Row not found.");
  const supabase = await createClient();
  const { error, count } = await supabase.from("child_care").delete({ count: "exact" }).eq("id", rowId).eq("child_id", childId);
  if (error) return dbProblem(error, "delete the row");
  if (!count) return fail("You can't delete this row.");
  refresh();
  return ok("Deleted.");
}

/**
 * "Leo is leaving": her educator sends the last day and why to Approvals (her coordinator or the Service Admin
 * decide); if her coordinator or the Service Admin say it, it is applied at once (public.child_leaving).
 */
export async function sayLeaving(childId: string, lastDay: string, reason: string): Promise<ActionResult> {
  if (!UUID.test(childId)) return fail("Child not found.");
  if (!DATE.test(lastDay)) return fail("Enter the last day.");
  if (!reason.trim()) return fail("Write why the child is leaving.");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("child_leaving", { p_child: childId, p_last_day: lastDay, p_reason: reason.trim() });
  if (error) return dbProblem(error, "save");
  refresh();
  return ok(data === "applied" ? "Saved: the last day is in Cared for by." : "Sent to your coordinator for approval.");
}

/**
 * Tick or untick a document the child needs (public.set_child_need). It never creates the document. Unticking needs a
 * reason, which the database keeps with the date (Irene, 06/12/2026; the same rule as in riskcare, 23/11/2026).
 */
export async function setChildNeed(childId: string, need: NeedKey, on: boolean, reason: string): Promise<ActionResult> {
  if (!UUID.test(childId)) return fail("Child not found.");
  if (!NEEDS.some((n) => n.key === need)) return fail("This document does not exist.");
  if (!on && !reason.trim()) return fail("Write why the child no longer needs it.");
  // The open support plans go to the archive first: if one can not, the check stays (Irene, 16/12/2026).
  if (!on) {
    const problem = await archivePlansOfNeed(childId, need, reason.trim(), (await getCurrentUser())?.profile?.fullName ?? "Someone");
    if (problem) return fail(problem);
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_child_need", {
    p_child: childId,
    p_need: need,
    p_on: on,
    p_reason: on ? null : reason.trim(),
  });
  if (error) return dbProblem(error, "save");
  refresh();
  return ok("Saved.");
}

/** Archive or restore a child or an adult (public.set_child_archived, public.set_contact_archived). */
export async function setArchived(kind: "child" | "contact", id: string, archived: boolean): Promise<ActionResult> {
  if (!UUID.test(id)) return fail("Not found.");
  const supabase = await createClient();
  const { error } =
    kind === "child"
      ? await supabase.rpc("set_child_archived", { p_child: id, p_on: archived })
      : await supabase.rpc("set_contact_archived", { p_contact: id, p_on: archived });
  if (error) return dbProblem(error, "save");
  refresh();
  return ok(archived ? "Archived." : "Restored.");
}

// ---------------------------------------------------------------- The people of a child

export type FoundPerson = {
  id: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  email: string | null;
  /** "Grandparent of Ruby Brown" (only the children the person can see). */
  children: string | null;
};

/** Search before adding someone: by name among the adults the person sees; in the whole service only by exact phone or email. */
export async function findPeople(text: string): Promise<FoundPerson[]> {
  const q = text.trim();
  if (q.length < 2) return [];
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("find_contacts", { p_text: q });
  if (error) return [];
  type Row = { id: string; first_name: string; last_name: string; phone: string | null; email: string | null; children: string | null };
  return ((data ?? []) as Row[]).map((r) => ({
    id: r.id,
    firstName: r.first_name,
    lastName: r.last_name,
    phone: r.phone,
    email: r.email,
    children: r.children,
  }));
}

export type NewPerson = { firstName: string; lastName: string; phone: string; email: string };

/**
 * A parent or guardian needs an email: it is how they get into the app and receive notices (Irene, 19/12/2026). The
 * database checks it too (trigger child_contacts_parent_email); other people (a grandmother who only collects) need none.
 */
const PARENT_NEEDS_EMAIL = "A parent or guardian needs an email: it is how they get into the app and receive notices.";

function checkLink(link: ChildLink): string | null {
  if (!RELATIONSHIPS.some((r) => r.key === link.relationship)) return "Choose the relationship.";
  if (link.relationship === "other" && !link.relationshipOther?.trim()) return "Write the relationship.";
  if (link.mustNotCollect && link.can_collect) return "Someone who must not collect can't be ticked as Can collect.";
  if (link.mustNotCollect && link.parent_guardian && typeof link.seesChild !== "boolean") {
    return "Answer if they can still see information about the child in the app.";
  }
  return null;
}

const linkPayload = (link: ChildLink) => ({
  relationship: link.relationship,
  relationship_other: link.relationship === "other" ? link.relationshipOther?.trim() || null : null,
  lives_with: link.livesWith,
  must_not_collect: link.mustNotCollect,
  must_not_collect_note: link.mustNotCollect ? link.mustNotCollectNote?.trim() || null : null,
  // Only when asked: the database gives the access back by itself when "Must not collect" is unticked.
  ...(link.mustNotCollect && link.parent_guardian ? { sees_child: link.seesChild !== false } : {}),
  ...Object.fromEntries(TICKS.map((t) => [t.key, Boolean(link[t.key])])),
});

/**
 * Add a person to a child: one already in the service (contactId) or a new one. alsoFor: brothers and sisters to add
 * them to with the same ticks ("Yes, the same for Ruby").
 */
export async function addPerson(input: {
  childId: string;
  contactId: string | null;
  person: NewPerson | null;
  link: ChildLink;
  alsoFor: string[];
}): Promise<ActionResult> {
  if (!UUID.test(input.childId)) return fail("Child not found.");
  if (input.contactId !== null && !UUID.test(input.contactId)) return fail("Person not found.");
  if (input.contactId === null) {
    const p = input.person;
    if (!p?.firstName.trim()) return fail("Enter the first name.");
    if (p.email.trim() && !EMAIL.test(p.email.trim())) return fail("Enter a valid email.");
    if (input.link.parent_guardian && !p.email.trim()) return fail(PARENT_NEEDS_EMAIL);
  }
  const problem = checkLink(input.link);
  if (problem) return fail(problem);

  const supabase = await createClient();
  const person = input.person && {
    first_name: input.person.firstName.trim(),
    last_name: input.person.lastName.trim(),
    phone: input.person.phone.trim(),
    email: input.person.email.trim(),
  };
  const { data, error } = await supabase.rpc("add_child_contact", {
    p_child: input.childId,
    p_contact: input.contactId,
    p_person: person,
    p_link: linkPayload(input.link),
  });
  if (error) return dbProblem(error, "add the person");
  const contactId = data as string;

  const notAdded: string[] = [];
  for (const sibling of input.alsoFor.filter((s) => UUID.test(s) && s !== input.childId)) {
    const more = await supabase.rpc("add_child_contact", {
      p_child: sibling,
      p_contact: contactId,
      p_person: null,
      p_link: linkPayload(input.link),
    });
    if (more.error) notAdded.push(more.error.message);
  }
  refresh();
  if (notAdded.length) return fail(`Added, but not to every brother or sister: ${notAdded.join(" ")}`);
  return ok(input.alsoFor.length ? `Added to ${input.alsoFor.length + 1} children.` : "Added.");
}

/** Change what an adult may do for a child (relationship, lives with, the ticks, must not collect). */
export async function updatePersonLink(childId: string, contactId: string, link: ChildLink): Promise<ActionResult> {
  if (!UUID.test(childId) || !UUID.test(contactId)) return fail("Person not found.");
  const problem = checkLink(link);
  if (problem) return fail(problem);
  const me = await getCurrentUser();
  const supabase = await createClient();
  const { error, count } = await supabase
    .from("child_contacts")
    .update({ ...linkPayload(link), updated_at: new Date().toISOString(), updated_by: me?.id }, { count: "exact" })
    .eq("child_id", childId)
    .eq("contact_id", contactId);
  if (error) return dbProblem(error, "save");
  if (!count) return fail("You can't change this.");
  refresh();
  return ok("Saved.");
}

/** Take an adult out of the people of a child (the person stays, with their other children). */
export async function removePersonLink(childId: string, contactId: string): Promise<ActionResult> {
  if (!UUID.test(childId) || !UUID.test(contactId)) return fail("Person not found.");
  const supabase = await createClient();
  const { error, count } = await supabase
    .from("child_contacts")
    .delete({ count: "exact" })
    .eq("child_id", childId)
    .eq("contact_id", contactId);
  if (error) return dbProblem(error, "remove the person");
  if (!count) return fail("You can't change this.");
  refresh();
  return ok("Removed from this child.");
}

// ---------------------------------------------------------------- Invite to the app

function emailProblem(message: string) {
  if (/rate limit/i.test(message)) return "Too many emails sent in a short time. Wait a few minutes and try again.";
  if (/already been registered/i.test(message)) return "This email already has a login in NQSphere.";
  return `The invitation could not be sent: ${message}`;
}

/**
 * Invite a parent or guardian to the app (role PARENT): the same invitation email as The Team. The login is made with
 * the service key; the database (public.link_contact_login) checks the rest and makes the person, with the session of
 * who invites. If that fails, the login is undone so the person can be invited again.
 */
export async function inviteContact(contactId: string): Promise<ActionResult> {
  if (!UUID.test(contactId)) return fail("Person not found.");
  const supabase = await createClient();
  const [access, row] = await Promise.all([
    supabase.rpc("contact_access", { p_contact: contactId }),
    supabase
      .from("contacts")
      .select("first_name, last_name, email, user_id, child_contacts(parent_guardian)")
      .eq("id", contactId)
      .maybeSingle(),
  ]);
  if (access.data !== "edit") return fail("You can't invite this person.");
  const c = row.data as
    | { first_name: string; last_name: string; email: string | null; user_id: string | null; child_contacts: { parent_guardian: boolean }[] }
    | null;
  if (!c) return fail("Person not found.");
  if (c.user_id) return fail("This person is already in the app.");
  if (!c.email) return fail("Add an email to the person first (Parent Registration Form).");
  if (!c.child_contacts.some((l) => l.parent_guardian)) return fail("Only a parent or guardian is invited to the app.");

  const admin = createAdminClient();
  const fullName = `${c.first_name} ${c.last_name}`.trim();
  const invited = await admin.auth.admin.inviteUserByEmail(c.email, { data: { full_name: fullName } });
  if (invited.error || !invited.data.user) return fail(emailProblem(invited.error?.message ?? "no user returned"));
  const linked = await supabase.rpc("link_contact_login", { p_contact: contactId, p_user: invited.data.user.id });
  if (linked.error) {
    await admin.auth.admin.deleteUser(invited.data.user.id);
    return fail(`The person could not be invited: ${linked.error.message}`);
  }
  refresh();
  return ok(`Invitation sent to ${c.email}.`);
}

/** Invite every parent or guardian the person can invite who has an email and no login ("Invite the 2 not in the app"). */
export async function inviteContacts(contactIds: string[]): Promise<ActionResult> {
  let sent = 0;
  const problems: string[] = [];
  for (const id of contactIds) {
    const r = await inviteContact(id);
    if (r.error !== undefined) problems.push(r.error);
    else sent++;
  }
  if (problems.length) return fail(`${sent} sent. Not sent: ${problems.join(" ")}`);
  return ok(sent === 1 ? "1 invitation sent." : `${sent} invitations sent.`);
}

/** Send the invitation again to a parent who has not accepted it yet. */
export async function resendContactInvitation(contactId: string): Promise<ActionResult> {
  if (!UUID.test(contactId)) return fail("Person not found.");
  const supabase = await createClient();
  const [access, row] = await Promise.all([
    supabase.rpc("contact_access", { p_contact: contactId }),
    supabase.from("contacts").select("user_id").eq("id", contactId).maybeSingle(),
  ]);
  if (access.data !== "edit" || !row.data?.user_id) return fail("You can't do this.");
  const admin = createAdminClient();
  const user = await admin.from("app_users").select("email, status").eq("id", row.data.user_id).maybeSingle();
  if (!user.data) return fail("Person not found.");
  if (user.data.status !== "invited") return fail("This person has already accepted the invitation.");
  const sent = await admin.auth.admin.inviteUserByEmail(user.data.email as string);
  if (sent.error) return fail(emailProblem(sent.error.message));
  await admin.from("app_users").update({ invited_at: new Date().toISOString() }).eq("id", row.data.user_id);
  refresh();
  return ok(`Invitation sent again to ${user.data.email}.`);
}
