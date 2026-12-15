import "server-only";
import { createClient } from "@/lib/supabase/server";
import { hhmm } from "@/lib/calendar/types";
import {
  isHow,
  isMeetingKind,
  STANDARD_ITEMS,
  type ActionDraft,
  type ActionItem,
  type Attendee,
  type Decision,
  type Meeting,
  type MeetingItem,
  type MeetingKind,
  type Participant,
  type TeamPerson,
} from "@/lib/meetings/types";
import type { StoredFile } from "@/lib/files/upload";

// Reading Meetings and Decisions (docs/base-reuniones.md). Everything with the person's session: RLS decides what each
// one sees (confidential ones only with their code, who made them or who was there; drafts only who wrote them).

const DECISION_COLUMNS =
  "id, number, title, why, how, topic, decided_on, decided_by, decided_by_name, people, evidence, files, about_id, about_name, policy_id, review_on, confidential, saved, replaces, meeting_id, item_id, emailed_at, emailed_to, draft_actions, created_by, created_by_name, created_at";

type DecisionRow = {
  id: string;
  number: string | null;
  title: string;
  why: string;
  how: string;
  topic: string;
  decided_on: string | null;
  decided_by: string | null;
  decided_by_name: string;
  people: Participant[] | null;
  evidence: string;
  files: StoredFile[] | null;
  about_id: string | null;
  about_name: string;
  policy_id: string | null;
  review_on: string | null;
  confidential: boolean;
  saved: boolean;
  replaces: string | null;
  meeting_id: string | null;
  item_id: string | null;
  emailed_at: string | null;
  emailed_to: string;
  draft_actions: ActionDraft[] | null;
  created_by: string | null;
  created_by_name: string;
  created_at: string;
};

const toDecision = (r: DecisionRow): Decision => ({
  id: r.id,
  number: r.number,
  title: r.title,
  why: r.why,
  how: isHow(r.how) ? r.how : "person",
  topic: r.topic,
  decidedOn: r.decided_on,
  decidedBy: r.decided_by,
  decidedByName: r.decided_by_name,
  people: Array.isArray(r.people) ? r.people : [],
  evidence: r.evidence,
  files: Array.isArray(r.files) ? r.files : [],
  aboutId: r.about_id,
  aboutName: r.about_name,
  policyId: r.policy_id,
  reviewOn: r.review_on,
  confidential: r.confidential,
  saved: r.saved,
  replaces: r.replaces,
  meetingId: r.meeting_id,
  itemId: r.item_id,
  emailedAt: r.emailed_at,
  emailedTo: r.emailed_to,
  draftActions: Array.isArray(r.draft_actions) ? r.draft_actions : [],
  createdBy: r.created_by,
  createdByName: r.created_by_name,
  createdAt: r.created_at,
});

export async function readDecisions(serviceId: string): Promise<Decision[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("decisions")
    .select(DECISION_COLUMNS)
    .eq("service_id", serviceId)
    .order("decided_on", { ascending: false, nullsFirst: true })
    .order("created_at", { ascending: false })
    .limit(3000);
  if (error) throw new Error(`Could not read the decisions: ${error.message}`);
  return (data as DecisionRow[]).map(toDecision);
}

export async function readDecision(id: string): Promise<Decision | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("decisions").select(DECISION_COLUMNS).eq("id", id).maybeSingle();
  if (error) throw new Error(`Could not read the decision: ${error.message}`);
  return data ? toDecision(data as DecisionRow) : null;
}

export type DecisionChange = { id: string; what: string; by: string; at: string };

export async function readDecisionChanges(decisionId: string): Promise<DecisionChange[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("decision_changes")
    .select("id, what, changed_by_name, changed_at")
    .eq("decision_id", decisionId)
    .order("changed_at", { ascending: false });
  if (error) throw new Error(`Could not read the changes of the decision: ${error.message}`);
  return data.map((c) => ({ id: c.id, what: c.what, by: c.changed_by_name, at: c.changed_at }));
}

const ACTION_COLUMNS = "id, title, assignee, assignee_name, due_on, done_at, done_by_name, decision_id, meeting_id, item_id";

type ActionRow = {
  id: string;
  title: string;
  assignee: string | null;
  assignee_name: string;
  due_on: string | null;
  done_at: string | null;
  done_by_name: string;
  decision_id: string | null;
  meeting_id: string | null;
  item_id: string | null;
};

const toAction = (r: ActionRow): ActionItem => ({
  id: r.id,
  title: r.title,
  assignee: r.assignee,
  assigneeName: r.assignee_name,
  due: r.due_on,
  doneAt: r.done_at,
  doneByName: r.done_by_name,
  decisionId: r.decision_id,
  meetingId: r.meeting_id,
  itemId: r.item_id,
});

export async function readActions(
  filter: { serviceId: string } | { assignee: string } | { decisionId: string } | { meetingId: string },
): Promise<ActionItem[]> {
  const supabase = await createClient();
  let query = supabase.from("action_items").select(ACTION_COLUMNS).order("due_on", { nullsFirst: false }).order("created_at");
  if ("serviceId" in filter) query = query.eq("service_id", filter.serviceId);
  else if ("assignee" in filter) query = query.eq("assignee", filter.assignee);
  else if ("decisionId" in filter) query = query.eq("decision_id", filter.decisionId);
  else query = query.eq("meeting_id", filter.meetingId);
  const { data, error } = await query.limit(3000);
  if (error) throw new Error(`Could not read the actions: ${error.message}`);
  return (data as ActionRow[]).map(toAction);
}

const MEETING_COLUMNS =
  "id, appointment_id, title, kind, held_on, start_time, end_time, place, status, confidential, shared_at, shared_by_name, additions, created_by, created_by_name, invited_at";

type MeetingRow = {
  id: string;
  appointment_id: string | null;
  title: string;
  kind: string;
  held_on: string;
  start_time: string | null;
  end_time: string | null;
  place: string;
  status: Meeting["status"];
  confidential: boolean;
  shared_at: string | null;
  shared_by_name: string;
  additions: Meeting["additions"] | null;
  created_by: string | null;
  created_by_name: string;
  invited_at: string | null;
};

const toMeeting = (r: MeetingRow): Meeting => ({
  id: r.id,
  appointmentId: r.appointment_id,
  title: r.title,
  kind: isMeetingKind(r.kind) ? r.kind : "other",
  heldOn: r.held_on,
  start: hhmm(r.start_time),
  end: hhmm(r.end_time),
  place: r.place,
  status: r.status,
  confidential: r.confidential,
  sharedAt: r.shared_at,
  sharedByName: r.shared_by_name,
  invitedAt: r.invited_at,
  additions: Array.isArray(r.additions) ? r.additions : [],
  createdBy: r.created_by,
  createdByName: r.created_by_name,
});

export async function readMeetings(serviceId: string): Promise<Meeting[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("meetings")
    .select(MEETING_COLUMNS)
    .eq("service_id", serviceId)
    .order("held_on", { ascending: false })
    .limit(2000);
  if (error) throw new Error(`Could not read the meetings: ${error.message}`);
  return (data as MeetingRow[]).map(toMeeting);
}

export async function readMeeting(id: string): Promise<Meeting | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("meetings").select(MEETING_COLUMNS).eq("id", id).maybeSingle();
  if (error) throw new Error(`Could not read the meeting: ${error.message}`);
  return data ? toMeeting(data as MeetingRow) : null;
}

export async function readItems(meetingId: string): Promise<MeetingItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("meeting_items")
    .select("id, title, detail, notes, position")
    .eq("meeting_id", meetingId)
    .order("position");
  if (error) throw new Error(`Could not read the agenda: ${error.message}`);
  return data;
}

/** The words of every agenda and minutes, for the search of the list of meetings (meeting id -> text). */
export async function readItemTexts(serviceId: string): Promise<Map<string, string>> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("meeting_items").select("meeting_id, title, notes").eq("service_id", serviceId).limit(10000);
  if (error) throw new Error(`Could not read the agendas: ${error.message}`);
  const out = new Map<string, string>();
  for (const i of data) out.set(i.meeting_id, `${out.get(i.meeting_id) ?? ""} ${i.title} ${i.notes}`);
  return out;
}

export async function readAttendees(meetingId: string): Promise<Attendee[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("meeting_people").select("user_id, name, attendance").eq("meeting_id", meetingId).order("name");
  if (error) throw new Error(`Could not read who is invited: ${error.message}`);
  return data.map((p) => ({ id: p.user_id, name: p.name, attendance: p.attendance }));
}

/** What each person invited answered in their Calendar (public.md_meeting_answers). */
export async function readAnswers(meetingId: string): Promise<Map<string, string>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("md_meeting_answers", { p_meeting: meetingId });
  if (error) throw new Error(`Could not read the answers: ${error.message}`);
  return new Map(((data ?? []) as { user_id: string; answer: string }[]).map((a) => [a.user_id, a.answer]));
}

export type Topic = { id: string; title: string; by: string };

export async function readTopics(serviceId: string): Promise<Topic[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("meeting_topics")
    .select("id, title, created_by_name")
    .eq("service_id", serviceId)
    .order("created_at");
  if (error) throw new Error(`Could not read the topics waiting: ${error.message}`);
  return data.map((t) => ({ id: t.id, title: t.title, by: t.created_by_name }));
}

/** The standard agenda of each kind of meeting: the service's own, or the usual one. */
export async function readStandardItems(serviceId: string): Promise<Record<MeetingKind, string[]>> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("meeting_types").select("kind, items").eq("service_id", serviceId);
  if (error) throw new Error(`Could not read the meeting types: ${error.message}`);
  const out = { ...STANDARD_ITEMS };
  for (const row of data) if (isMeetingKind(row.kind) && Array.isArray(row.items)) out[row.kind] = row.items as string[];
  return out;
}

/** The office address of the service (its details in Platform > Services), written in one line; "" if it has none. */
export async function readOfficeAddress(serviceId: string): Promise<string> {
  const supabase = await createClient();
  const { data } = await supabase.from("services").select("address_line1, suburb, state, postcode").eq("id", serviceId).maybeSingle();
  if (!data) return "";
  const town = [data.suburb, data.state, data.postcode].filter(Boolean).join(" ");
  return [data.address_line1, town].filter(Boolean).join(", ");
}

/** The team of the service, to invite, to give an action or to say who was there (public.md_team). */
export async function readTeam(): Promise<TeamPerson[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("md_team");
  if (error) throw new Error(`Could not read the team: ${error.message}`);
  return ((data ?? []) as { user_id: string; full_name: string; role_name: string | null }[]).map((p) => ({
    id: p.user_id,
    name: p.full_name,
    role: p.role_name ?? "",
  }));
}

/** The minutes of a meeting the person was invited to, once shared (public.md_minutes_read). */
export type SharedMinutes = {
  title: string;
  held_on: string;
  start_time: string | null;
  end_time: string | null;
  place: string;
  shared_at: string;
  shared_by_name: string;
  people: Attendee[];
  items: { id: string; title: string; detail: string; notes: string }[];
  decisions: { id: string; title: string; why: string; item_id: string | null }[];
  actions: { id: string; title: string; who: string; due: string | null; done: boolean; item_id: string | null }[];
  additions: Meeting["additions"];
};

export async function readSharedMinutes(meetingId: string): Promise<SharedMinutes | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("md_minutes_read", { p_meeting: meetingId });
  if (error) throw new Error(`Could not read the minutes: ${error.message}`);
  return (data ?? null) as SharedMinutes | null;
}

/** The agenda of a meeting the person was invited to, before its minutes are shared (public.md_agenda_read). */
export type InviteAgenda = {
  title: string;
  held_on: string;
  start_time: string | null;
  end_time: string | null;
  place: string;
  status: "agenda" | "minutes";
  organiser: string;
  appointment_id: string | null;
  /** null for the organiser. */
  my_answer: "waiting" | "accepted" | "declined" | null;
  people: { id: string; name: string }[];
  items: { id: string; title: string; detail: string; mine: boolean }[];
};

export async function readInviteAgenda(meetingId: string): Promise<InviteAgenda | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("md_agenda_read", { p_meeting: meetingId });
  if (error) throw new Error(`Could not read the agenda: ${error.message}`);
  return (data ?? null) as InviteAgenda | null;
}
