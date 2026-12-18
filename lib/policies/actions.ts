"use server";

import { refresh } from "next/cache";
import { AUTH } from "@/lib/auth/codes";
import { getCurrentUser, hasAuth, timeZoneOf } from "@/lib/auth/current-user";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { createClient } from "@/lib/supabase/server";
import { emailLayout } from "@/lib/email/layout";
import { sendEmail, emailConfigurationProblem } from "@/lib/email/resend";
import { formatDate } from "@/lib/date-format";
import {
  CHANGE_MAX,
  cleanParts,
  isDate,
  labelOf,
  NOTE_MAX,
  NUMBER_MAX,
  SECTION_MAX,
  SECTIONS_MAX,
  TITLE_MAX,
  type Part,
  type PolicyKind,
  type Section,
} from "@/lib/policies/types";
import { paperPolicy, type Paper } from "@/lib/policies/paper";
import { readParts, readPublished, readSections } from "@/lib/policies/read";
import { todayIn } from "@/lib/time-zones";

// Changing Policies (docs/base-policies.md). Every write goes through a function of the database (SQL in the chat),
// which checks who may: GOVERNANCE.POLICIES.MANAGE in their own service, or PLATFORM.POLICIES.MANAGE for any service
// (NQSphere preparing it). These checks give a clear message and decide nothing alone.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** May the person change the policies of this service? */
async function manager(serviceId: string) {
  const me = await getCurrentUser();
  if (!me || !UUID.test(serviceId)) return null;
  if (hasAuth(me, AUTH.PLATFORM_POLICIES_MANAGE)) return me;
  return me.service?.id === serviceId && hasAuth(me, AUTH.GOVERNANCE_POLICIES_MANAGE) ? me : null;
}

/** The database says why in its own words (raise exception); the rest stays generic. */
function said(error: { code?: string; message: string }): string {
  if (error.code === "23505") return "There is already a policy with this number.";
  if (error.code === "42501") return "You can't do this.";
  if (error.code === "P0001") return error.message;
  return `Could not save: ${error.message}`;
}

export type DraftInput = { serviceId: string; policyId: string | null; kind: PolicyKind; number: string; title: string; parts: Part[] };

/** Saves the draft of the next version (a new policy when there is no id). The published one stays as it is. */
export async function saveDraft(input: DraftInput): Promise<{ id: string } | { error: string }> {
  if (!(await manager(input.serviceId))) return { error: "You can't do this." };
  if (input.policyId && !UUID.test(input.policyId)) return { error: "Policy not found." };
  const number = String(input.number ?? "").trim();
  const title = String(input.title ?? "").trim();
  if (!title) return { error: "Write the title." };
  if (title.length > TITLE_MAX) return { error: `The title is too long (at most ${TITLE_MAX}).` };
  if (number.length > NUMBER_MAX) return { error: `The number is too long (at most ${NUMBER_MAX}).` };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("policy_save_draft", {
    p_policy: input.policyId,
    p_service: input.serviceId,
    p_kind: input.kind === "opening" ? "opening" : "policy",
    p_number: input.kind === "opening" ? "" : number,
    p_title: title,
    p_parts: cleanParts(input.parts),
  });
  if (error) return { error: said(error) };
  refresh();
  return { id: data as string };
}

async function run(rpc: string, args: Record<string, unknown>, done: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc(rpc, args);
  if (error) return fail(said(error));
  refresh();
  return ok(done);
}

export async function discardDraft(policyId: string): Promise<ActionResult> {
  if (!UUID.test(policyId)) return fail("Policy not found.");
  return run("policy_discard_draft", { p_policy: policyId }, "Draft discarded.");
}

export type PublishInput = {
  policyId: string;
  effective: string;
  nextReview: string;
  changeNote: string;
  askTeam: boolean;
  tellFamilies: boolean;
  noteIds: string[];
};

export async function publishPolicy(input: PublishInput): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!me?.service || !hasAuth(me, AUTH.GOVERNANCE_POLICIES_MANAGE) || !UUID.test(input.policyId)) return fail("You can't do this.");
  if (!isDate(input.effective)) return fail("Choose the day it is in force from.");
  if (!isDate(input.nextReview)) return fail("Choose the next review.");
  if (input.nextReview < input.effective) return fail("The next review can't be before the day it is in force.");
  const note = String(input.changeNote ?? "").trim();
  if (note.length > CHANGE_MAX) return fail(`The amendments are too long (at most ${CHANGE_MAX}).`);
  const supabase = await createClient();
  // A modification says what changed (Irene, 08/12/2026); the first version is not one.
  if (!note) {
    const before = await supabase
      .from("policy_versions")
      .select("id", { count: "exact", head: true })
      .eq("policy_id", input.policyId)
      .eq("kind", "publish")
      .not("published_at", "is", null);
    if (before.error) return fail(said(before.error));
    if (before.count) return fail("Write the amendments: what changed in this version.");
  }
  const { data, error } = await supabase.rpc("policy_publish", {
    p_policy: input.policyId,
    p_effective: input.effective,
    p_next_review: input.nextReview,
    p_change_note: note,
    p_ask_team: Boolean(input.askTeam),
    p_tell_families: Boolean(input.tellFamilies),
    p_note_ids: (input.noteIds ?? []).filter((id) => UUID.test(id)),
  });
  if (error) return fail(said(error));
  const version = data as number;

  let families = "";
  if (input.tellFamilies) families = await emailFamilies(input.policyId, version, note, input.effective);
  refresh();
  return ok(`Version ${version} published.${families}`);
}


/** One email to each parent or guardian of the children of the service. What happened is said to who published. */
async function emailFamilies(policyId: string, version: number, change: string, effective: string): Promise<string> {
  const me = await getCurrentUser();
  if (!me?.service) return "";
  const problem = emailConfigurationProblem();
  if (problem) return ` The families were not emailed. ${problem}`;
  const supabase = await createClient();
  const [emails, policy] = await Promise.all([
    supabase.rpc("policy_family_emails", { p_service: me.service.id }),
    supabase.from("policies").select("number, title").eq("id", policyId).maybeSingle(),
  ]);
  if (emails.error || !policy.data) return ` The families could not be emailed: ${emails.error?.message ?? "policy not found"}.`;
  const list = (emails.data ?? []) as string[];
  if (!list.length) return " No family has an email address: nobody was emailed.";

  const name = labelOf(policy.data);
  const from = formatDate(effective, "dd/mm/yyyy", timeZoneOf(me));
  const site = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ?? "";
  const link = site ? `${site}/governance/policies/${policyId}` : "";
  const lines = [
    `${me.service.name} has updated the policy "${name}".`,
    `It applies from ${from}.`,
    ...(change ? [`Amendments: ${change}`] : []),
  ];
  // The common look of the emails (Irene, 18/12/2026): the service on top, the link behind a button.
  const { html, text } = emailLayout({
    from: me.service.name,
    title: `${name} has changed`,
    paragraphs: lines,
    ...(link ? { button: { label: "Read the policy", href: link } } : {}),
  });

  let sent = 0;
  let failed = 0;
  for (const to of list) {
    const result = await sendEmail({
      to,
      subject: `${me.service.name}: ${name} has changed`,
      text,
      html,
      idempotencyKey: `policy-${policyId}-${version}-${to}`,
    });
    if (result.ok) sent++;
    else failed++;
  }
  return ` Emailed ${sent} ${sent === 1 ? "family address" : "family addresses"}${failed ? `; ${failed} could not be sent` : ""}.`;
}

/** Reviewed and nothing to change: a new review date, same version. */
export async function markReviewed(policyId: string, nextReview: string, comment: string): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!me || !UUID.test(policyId)) return fail("You can't do this.");
  if (!isDate(nextReview) || nextReview <= todayIn(timeZoneOf(me))) return fail("Choose a next review after today.");
  return run(
    "policy_reviewed",
    { p_policy: policyId, p_next_review: nextReview, p_comment: String(comment ?? "").trim().slice(0, CHANGE_MAX) },
    "Reviewed. The next review has its new date.",
  );
}

export async function setPolicyArchived(policyId: string, archived: boolean): Promise<ActionResult> {
  if (!UUID.test(policyId)) return fail("Policy not found.");
  return run(
    "policy_set_archived",
    { p_policy: policyId, p_archived: archived },
    archived ? "Archived: nobody but who manages sees it." : "Restored.",
  );
}

export async function deletePolicy(policyId: string): Promise<ActionResult> {
  if (!UUID.test(policyId)) return fail("Policy not found.");
  return run("policy_delete", { p_policy: policyId }, "Deleted.");
}

export async function addNote(policyId: string, note: string): Promise<ActionResult> {
  const text = String(note ?? "").trim();
  if (!UUID.test(policyId)) return fail("Policy not found.");
  if (!text) return fail("Write the note.");
  if (text.length > NOTE_MAX) return fail(`The note is too long (at most ${NOTE_MAX}).`);
  return run("policy_note_add", { p_policy: policyId, p_note: text }, "Noted for the next review.");
}

export async function dismissNote(noteId: string): Promise<ActionResult> {
  if (!UUID.test(noteId)) return fail("Note not found.");
  return run("policy_note_dismiss", { p_note: noteId }, "Dismissed.");
}

export async function confirmRead(versionId: string): Promise<ActionResult> {
  if (!UUID.test(versionId)) return fail("Policy not found.");
  return run("policy_confirm_read", { p_version: versionId }, "Thank you. It is recorded.");
}

/** The manual in force today, to print it (components/policies/print-policies.tsx). */
export async function manualToPrint(): Promise<Paper | { error: string }> {
  const me = await getCurrentUser();
  if (!me?.service || !hasAuth(me, AUTH.GOVERNANCE_POLICIES)) return { error: "You can't do this." };
  const zone = timeZoneOf(me);
  const today = todayIn(zone);
  const format = me.profile?.dateFormat ?? "dd/mm/yyyy";
  const write = (date: string) => formatDate(date, format, zone);
  const all = await readPublished(me.service.id, today);
  const list = [...all.openings, ...all.policies];
  if (!list.length) return { error: "Nothing is published yet." };
  const parts = await readParts(list.map((x) => x.version.id));
  return {
    serviceName: me.service.name,
    manual: { asAt: write(today) },
    policies: list.map((x) => paperPolicy(x.policy, x.version, parts.get(x.version.id) ?? [], { today, manual: true, write })),
  };
}

// ---------- the skeleton and the load ----------

export type SkeletonItem = { id: string | null; title: string };

/** The whole list, in its order: the sections of every policy, or the opening pages. */
export async function saveSkeleton(serviceId: string, what: "sections" | "openings", items: SkeletonItem[]): Promise<ActionResult> {
  if (!(await manager(serviceId))) return fail("You can't do this.");
  const clean = (items ?? []).map((i) => ({ id: i.id && UUID.test(i.id) ? i.id : null, title: String(i.title ?? "").trim() }));
  if (clean.some((i) => !i.title)) return fail("Every line needs a name.");
  if (clean.some((i) => i.title.length > SECTION_MAX)) return fail(`A name is too long (at most ${SECTION_MAX}).`);
  if (new Set(clean.map((i) => i.title.toLowerCase())).size !== clean.length) return fail("Two lines have the same name.");
  if (clean.length > SECTIONS_MAX) return fail(`At most ${SECTIONS_MAX} lines.`);
  return run(what === "sections" ? "policy_sections_save" : "policy_openings_save", { p_service: serviceId, p_items: clean }, "Saved.");
}

/** The sections found in the Word, saved before its policies: they come back with their ids. */
export async function saveSectionsForLoad(serviceId: string, items: SkeletonItem[]): Promise<Section[] | { error: string }> {
  const saved = await saveSkeleton(serviceId, "sections", items);
  if (saved.error !== undefined) return { error: saved.error };
  return readSections(serviceId);
}

export type LoadItem = {
  kind: PolicyKind;
  number: string;
  title: string;
  parts: Part[];
  effective: string;
  review: string | null;
  amendments: string;
};

/** Loads some policies of the Word as version 1, in force (the screen sends them in small groups). */
export async function loadPolicies(
  serviceId: string,
  items: LoadItem[],
): Promise<{ loaded: number; skipped: string[] } | { error: string }> {
  if (!(await manager(serviceId))) return { error: "You can't do this." };
  const clean = (items ?? []).slice(0, 50).map((i) => ({
    kind: i.kind === "opening" ? "opening" : "policy",
    number: String(i.number ?? "").trim().slice(0, NUMBER_MAX),
    title: String(i.title ?? "").trim().slice(0, TITLE_MAX),
    parts: cleanParts(i.parts),
    effective: i.effective,
    review: i.review,
    amendments: String(i.amendments ?? "").trim().slice(0, CHANGE_MAX),
  }));
  if (clean.some((i) => !i.title || !isDate(i.effective) || (i.review !== null && !isDate(i.review)))) {
    return { error: "A policy has no title or a wrong date." };
  }
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("policy_load", { p_service: serviceId, p_items: clean });
  if (error) return { error: said(error) };
  refresh();
  return data as { loaded: number; skipped: string[] };
}

/** The text of a policy already loaded, to check it from the load screen. */
export async function loadedText(serviceId: string, policyId: string): Promise<Part[] | { error: string }> {
  if (!(await manager(serviceId)) || !UUID.test(policyId)) return { error: "You can't do this." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("policy_versions")
    .select("parts")
    .eq("policy_id", policyId)
    .eq("service_id", serviceId)
    .eq("kind", "publish")
    .not("published_at", "is", null)
    .order("version", { ascending: false })
    .limit(1);
  if (error) return { error: said(error) };
  return cleanParts(data[0]?.parts);
}

/** Takes away what NQSphere loaded and the service has not touched yet, to load it again. */
export async function unloadPolicies(serviceId: string): Promise<ActionResult> {
  const me = await manager(serviceId);
  if (!me || !hasAuth(me, AUTH.PLATFORM_POLICIES_MANAGE)) return fail("You can't do this.");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("policy_unload", { p_service: serviceId });
  if (error) return fail(said(error));
  refresh();
  return ok(`${data as number} removed. Anything the service has already changed stays.`);
}
