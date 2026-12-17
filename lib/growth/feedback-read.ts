import "server-only";
import { readHidden } from "@/lib/children/read";
import { createClient } from "@/lib/supabase/server";
import { readContent } from "@/lib/forms/content";
import { formKind } from "@/lib/forms/kinds";
import { storedAnswers } from "@/lib/forms/read";
import type { FamilyContact, FeedbackRequest, FeedbackRound, SharedFeedback } from "@/lib/growth/feedback";
import { flatten, type QuestionSet } from "@/lib/growth/family-questions";
import { UUID } from "@/lib/growth/types";

// Reading the family feedback of a plan with the session of the person. The tables are only open to the coordinators of the
// educator (never the educator: RLS, SQL of 06/12/2026); the educator reads what the coordinator shared through a database
// function (growth_feedback_shared) that already took out what was not shared.

/** The relationships that count as "the parents" of a child. */
const PARENT_RELATIONSHIPS = ["mother", "father", "guardian"];

type CareRow = { child_id: string };
type LinkRow = {
  contact_id: string;
  relationship: string;
  children: { first_name: string } | null;
  contacts: { first_name: string; last_name: string; email: string | null } | null;
};

/** The mothers, fathers and guardians of the children an educator cares for today (one row per person, whatever their children). */
export async function readFamilyContacts(educatorId: string, today: string): Promise<FamilyContact[]> {
  if (!UUID.test(educatorId)) return [];
  const supabase = await createClient();
  const care = await supabase
    .from("child_care")
    .select("child_id")
    .eq("educator_id", educatorId)
    .lte("starts_on", today)
    .or(`ends_on.is.null,ends_on.gte.${today}`);
  if (care.error) throw new Error(`Could not read the children: ${care.error.message}`);
  const childIds = [...new Set((care.data as CareRow[]).map((c) => c.child_id))];
  if (childIds.length === 0) return [];
  const links = await supabase
    .from("child_contacts")
    .select("child_id, contact_id, relationship, children(first_name), contacts(first_name, last_name, email)")
    .in("child_id", childIds)
    .in("relationship", PARENT_RELATIONSHIPS);
  if (links.error) throw new Error(`Could not read the parents: ${links.error.message}`);
  const byContact = new Map<string, FamilyContact>();
  // Not who sees nothing of the child (a court order): the email would tell them who educates them.
  const hidden = await readHidden();
  for (const l of links.data as unknown as (LinkRow & { child_id: string })[]) {
    if (!l.contacts || hidden.has(`${l.contact_id}:${l.child_id}`)) continue;
    const found = byContact.get(l.contact_id) ?? {
      contactId: l.contact_id,
      name: `${l.contacts.first_name} ${l.contacts.last_name}`.trim(),
      email: l.contacts.email?.includes("@") ? l.contacts.email.trim() : null,
      children: [],
    };
    if (l.children?.first_name && !found.children.includes(l.children.first_name))
      found.children.push(l.children.first_name);
    byContact.set(l.contact_id, found);
  }
  return [...byContact.values()].sort((a, b) => a.name.localeCompare(b.name));
}

type RoundRow = {
  id: string;
  status: "open" | "closed";
  closes_on: string;
  created_at: string;
  created_by_name: string;
  subject: string;
  body: string;
  form: unknown;
  closed_at: string | null;
};
type RequestRow = {
  id: string;
  round_id: string;
  contact_name: string;
  email: string;
  sent_at: string | null;
  send_error: string | null;
  answered_at: string | null;
  answers: unknown;
  may_see_name: boolean;
  name_visible: boolean;
  shared_at: string | null;
};

/** The rounds of a plan with every parent asked, newest first. Empty for whoever is not a coordinator of the educator (RLS). */
export async function readRounds(planId: string): Promise<FeedbackRound[]> {
  if (!UUID.test(planId)) return [];
  const kind = formKind("growth_family")!;
  const supabase = await createClient();
  const rounds = await supabase
    .from("growth_feedback_rounds")
    .select("id, status, closes_on, created_at, created_by_name, subject, body, form, closed_at")
    .eq("plan_id", planId)
    .order("created_at", { ascending: false });
  if (rounds.error) throw new Error(`Could not read the family feedback: ${rounds.error.message}`);
  const rows = rounds.data as unknown as RoundRow[];
  if (rows.length === 0) return [];
  const requests = await supabase
    .from("growth_feedback_requests")
    .select(
      "id, round_id, contact_name, email, sent_at, send_error, answered_at, answers, may_see_name, name_visible, shared_at",
    )
    .in(
      "round_id",
      rows.map((r) => r.id),
    )
    .order("contact_name");
  if (requests.error) throw new Error(`Could not read the family feedback: ${requests.error.message}`);
  const byRound = new Map<string, FeedbackRequest[]>();
  for (const q of requests.data as unknown as RequestRow[]) {
    const list = byRound.get(q.round_id) ?? [];
    list.push({
      id: q.id,
      contactName: q.contact_name,
      email: q.email,
      sentAt: q.sent_at,
      sendError: q.send_error,
      answeredAt: q.answered_at,
      answers: q.answered_at ? storedAnswers(q.answers) : null,
      mayName: q.may_see_name,
      nameVisible: q.name_visible,
      sharedAt: q.shared_at,
    });
    byRound.set(q.round_id, list);
  }
  return rows.map((r) => ({
    id: r.id,
    status: r.status,
    closesOn: r.closes_on,
    createdAt: r.created_at,
    createdByName: r.created_by_name,
    subject: r.subject,
    body: r.body,
    form: readContent(kind, r.form),
    closedAt: r.closed_at,
    requests: byRound.get(r.id) ?? [],
  }));
}

type SharedRow = {
  response_id: string;
  round_id: string;
  asked_at: string;
  shared_at: string;
  shared_by: string | null;
  form: unknown;
  name: string | null;
  answers: unknown;
};

/** The answers the coordinator shared with the educator of the plan, one by one (the database function takes the rest out). */
export async function readShared(planId: string): Promise<SharedFeedback[]> {
  if (!UUID.test(planId)) return [];
  const kind = formKind("growth_family")!;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("growth_feedback_shared", { p_plan: planId });
  if (error) throw new Error(`Could not read the family feedback: ${error.message}`);
  return ((Array.isArray(data) ? data : []) as SharedRow[]).map((r) => ({
    id: r.response_id,
    roundId: r.round_id,
    askedAt: r.asked_at,
    sharedAt: r.shared_at,
    sharedBy: r.shared_by ?? "Your coordinator",
    form: readContent(kind, r.form),
    name: r.name,
    answers: storedAnswers(r.answers),
  }));
}

/** The message a coordinator saved as their own ("My message"). */
export async function readMyMessage(userId: string): Promise<{ subject: string; body: string } | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("growth_feedback_messages")
    .select("subject, body")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(`Could not read your message: ${error.message}`);
  return data ? { subject: data.subject as string, body: data.body as string } : null;
}

/** The templates of questions the coordinator saved (hers only: RLS), as sets to start from. */
export async function readFamilyTemplates(): Promise<QuestionSet[]> {
  const kind = formKind("growth_family")!;
  const supabase = await createClient();
  const { data, error } = await supabase.from("growth_family_templates").select("id, name, content").order("name");
  // Until the table exists (the SQL of 07/12/2026) there are no templates; the rest of the page works.
  if (error?.code === "42P01" || error?.code === "PGRST205") return [];
  if (error) throw new Error(`Could not read your templates: ${error.message}`);
  return (data as unknown as { id: string; name: string; content: unknown }[]).map((t) => {
    const { title, fields } = flatten(readContent(kind, t.content));
    return { key: `mine:${t.id}`, label: `My template: ${t.name}`, title, fields, templateId: t.id };
  });
}
