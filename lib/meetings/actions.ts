"use server";

import { createHash } from "node:crypto";
import { refresh } from "next/cache";
import { AUTH } from "@/lib/auth/codes";
import { getCurrentUser, hasAuth, timeZoneOf, type CurrentUser } from "@/lib/auth/current-user";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { createClient } from "@/lib/supabase/server";
import { emailConfigurationProblem, sendEmail } from "@/lib/email/resend";
import { emailLayout, type EmailContent } from "@/lib/email/layout";
import { formatDate } from "@/lib/date-format";
import type { StoredFile } from "@/lib/files/upload";
import { readAttendees, readMeeting, readStandardItems } from "@/lib/meetings/read";
import {
  ACTION_MAX,
  EVIDENCE_MAX,
  FILES_MAX,
  isDay,
  isHow,
  isMeetingKind,
  ITEM_MAX,
  MEETING_TITLE_MAX,
  NOTES_MAX,
  PEOPLE_MAX,
  PLACE_MAX,
  timeText,
  TITLE_MAX,
  TOPICS,
  WHY_MAX,
  type ActionDraft,
  type How,
  type Participant,
} from "@/lib/meetings/types";

// Changing Meetings and Decisions (docs/base-reuniones.md). Every write goes through a function of the database (SQL in
// the chat, public.md_*), which checks who may. These checks give a clear message and decide nothing alone.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

const text = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);
const id = (v: unknown) => (typeof v === "string" && UUID.test(v) ? v : null);

/** The database says why in its own words (raise exception); the rest stays generic. */
function said(error: { code?: string; message: string }): string {
  if (error.code === "42501") return "You can't do this.";
  if (error.code === "P0001") return error.message;
  return `Could not save: ${error.message}`;
}

async function manager(): Promise<(CurrentUser & { service: NonNullable<CurrentUser["service"]> }) | null> {
  const me = await getCurrentUser();
  return me?.service && hasAuth(me, AUTH.GOVERNANCE_MEETINGS_AND_DECISIONS) ? { ...me, service: me.service } : null;
}

async function run(rpc: string, args: Record<string, unknown>, done: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc(rpc, args);
  if (error) return fail(said(error));
  refresh();
  return ok(done);
}

const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/+$/, "");

/** One email to each address, with the common look (lib/email/layout.ts); says how it went. */
async function emailEach(to: string[], subject: string, content: EmailContent, key: string) {
  const problem = emailConfigurationProblem();
  if (problem) return { sent: 0, said: `The email was not sent. ${problem}` };
  if (!to.length) return { sent: 0, said: "Nobody with an email address: nothing was sent." };
  const { html, text: plain } = emailLayout(content);
  let sent = 0;
  for (const address of to) {
    const result = await sendEmail({ to: address, subject, text: plain, html, idempotencyKey: `${key}-${address}` });
    if (result.ok) sent++;
  }
  const failed = to.length - sent;
  return { sent, said: `Emailed ${sent} ${sent === 1 ? "person" : "people"}${failed ? `; ${failed} could not be sent` : ""}.` };
}

// ---------- decisions ----------

export type DecisionInput = {
  /** Empty to record a new one; the id of an unfinished one to finish it. */
  id?: string;
  title: string;
  why: string;
  how: How;
  topic: string;
  decidedOn: string;
  decidedBy: string;
  people: Participant[];
  evidence: string;
  files: StoredFile[];
  aboutId: string;
  policyId: string;
  reviewOn: string;
  confidential: boolean;
  replaces: string;
  meetingId: string;
  itemId: string;
  actions: ActionDraft[];
  /** Finish later: only the sentence is needed. */
  draft: boolean;
  /** Email who was there with what was agreed. */
  sendEmail: boolean;
};

const cleanActions = (list: ActionDraft[]) =>
  (list ?? [])
    .map((a) => ({
      title: text(a.title, ACTION_MAX),
      assignees: (a.assignees ?? []).filter((x) => UUID.test(x)).slice(0, PEOPLE_MAX),
      due: isDay(a.due) ? a.due : "",
    }))
    .filter((a) => a.title)
    .slice(0, 20);

/** Only files of this service's folder of decisions are kept. */
const cleanFiles = (serviceId: string, files: StoredFile[]) =>
  (files ?? [])
    .filter((f) => typeof f?.path === "string" && f.path.startsWith(`${serviceId}/decisions/`) && !f.path.includes(".."))
    .slice(0, FILES_MAX)
    .map((f) => ({ path: f.path, name: text(f.name, 200), size: Number(f.size) || 0, type: text(f.type, 100) }));

export async function saveDecision(input: DecisionInput): Promise<ActionResult> {
  const me = await manager();
  if (!me) return fail("You can't do this.");
  const title = text(input.title, TITLE_MAX);
  const why = text(input.why, WHY_MAX);
  if (!title) return fail("Write what was decided.");
  if (!isHow(input.how)) return fail("Choose how it was decided.");
  if (!input.draft) {
    if (!why) return fail("Write why: it is what you will look for later.");
    if (!isDay(input.decidedOn)) return fail("Choose the day it was decided.");
    if (!id(input.decidedBy)) return fail("Choose who decided.");
    if (!(TOPICS as readonly string[]).includes(input.topic)) return fail("Choose the topic.");
    if (cleanActions(input.actions).some((a) => !a.assignees.length)) return fail("Choose who does each action.");
  }
  const people = (input.people ?? [])
    .map((p) => ({ id: id(p.id), name: text(p.name, 120) }))
    .filter((p) => p.name)
    .slice(0, PEOPLE_MAX);

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("md_decision_save", {
    p_id: id(input.id),
    p: {
      title,
      why,
      how: input.how,
      topic: text(input.topic, 40),
      decided_on: isDay(input.decidedOn) ? input.decidedOn : null,
      decided_by: id(input.decidedBy),
      people,
      evidence: text(input.evidence, EVIDENCE_MAX),
      files: cleanFiles(me.service.id, input.files),
      about_id: id(input.aboutId),
      policy_id: id(input.policyId),
      review_on: isDay(input.reviewOn) ? input.reviewOn : null,
      confidential: Boolean(input.confidential),
      replaces: id(input.replaces),
      meeting_id: id(input.meetingId),
      item_id: id(input.itemId),
      actions: cleanActions(input.actions),
      draft: Boolean(input.draft),
    },
  });
  if (error) return fail(said(error));

  let mail = "";
  if (!input.draft && input.sendEmail) mail = ` ${await emailAgreement(me, data as string)}`;
  refresh();
  return ok(input.draft ? "Kept to finish later." : `Decision saved.${mail}`);
}

/** What was decided and why, to who was there (never the notes). A copy of who got it stays on the decision. */
async function emailAgreement(me: CurrentUser, decisionId: string): Promise<string> {
  const supabase = await createClient();
  const [decision, recipients] = await Promise.all([
    supabase.from("decisions").select("title, why, decided_on, decided_by_name").eq("id", decisionId).maybeSingle(),
    supabase.rpc("md_decision_recipients", { p_decision: decisionId }),
  ]);
  if (!decision.data || recipients.error) return "The email could not be prepared.";
  const list = (recipients.data ?? []) as { full_name: string; email: string }[];
  const d = decision.data;
  const service = me.service?.name ?? "";
  const result = await emailEach(
    list.map((r) => r.email),
    `${service}: what we agreed`,
    {
      from: service,
      title: d.title,
      intro: "This is what we agreed.",
      facts: [
        { label: "Decided on", value: formatDate(d.decided_on, "dd/mm/yyyy", timeZoneOf(me)) },
        { label: "Decided by", value: d.decided_by_name },
      ],
      paragraphs: [`Why: ${d.why}`],
      note: `If something is not right, tell ${me.profile?.fullName ?? "your service"}.`,
    },
    `decision-${decisionId}`,
  );
  if (result.sent) {
    await supabase.rpc("md_decision_emailed", { p_decision: decisionId, p_to: list.map((r) => r.full_name).join(", ") });
  }
  return result.said;
}

/** A typo or a wrong detail of a saved decision: what it said before stays in its history. */
export async function correctDecision(input: {
  id: string;
  title: string;
  why: string;
  topic: string;
  evidence: string;
  files: StoredFile[];
}): Promise<ActionResult> {
  const me = await manager();
  if (!me || !id(input.id)) return fail("You can't do this.");
  const title = text(input.title, TITLE_MAX);
  const why = text(input.why, WHY_MAX);
  if (!title || !why) return fail("Write what was decided and why.");
  if (!(TOPICS as readonly string[]).includes(input.topic)) return fail("Choose the topic.");
  return run(
    "md_decision_correct",
    {
      p_id: input.id,
      p: { title, why, topic: input.topic, evidence: text(input.evidence, EVIDENCE_MAX), files: cleanFiles(me.service.id, input.files) },
    },
    "Corrected. What it said before is in its history.",
  );
}

export async function reviewDecision(decisionId: string, next: string): Promise<ActionResult> {
  if (!(await manager()) || !id(decisionId)) return fail("You can't do this.");
  if (next && !isDay(next)) return fail("The date is not right.");
  return run("md_decision_reviewed", { p_id: decisionId, p_next: next || null }, "Reviewed.");
}

export async function deleteDraft(decisionId: string): Promise<ActionResult> {
  if (!(await manager()) || !id(decisionId)) return fail("You can't do this.");
  return run("md_decision_delete", { p_id: decisionId }, "Deleted.");
}

// ---------- meetings ----------

export type MeetingInput = {
  id?: string;
  title: string;
  kind: string;
  heldOn: string;
  start: string;
  end: string;
  place: string;
  confidential: boolean;
  guests: string[];
};

export async function saveMeeting(input: MeetingInput): Promise<{ id: string } | { error: string }> {
  const me = await manager();
  if (!me) return { error: "You can't do this." };
  const title = text(input.title, MEETING_TITLE_MAX);
  if (!title) return { error: "Write the name of the meeting." };
  if (!isMeetingKind(input.kind)) return { error: "Choose the type." };
  if (!isDay(input.heldOn)) return { error: "Choose the date." };
  const start = text(input.start, 5);
  const end = text(input.end, 5);
  if ((start === "") !== (end === "")) return { error: "Write both times, or none." };
  if (start && (!TIME.test(start) || !TIME.test(end) || end <= start)) return { error: "The times are not right." };
  const items = id(input.id) ? [] : (await readStandardItems(me.service.id))[input.kind];

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("md_meeting_save", {
    p_id: id(input.id),
    p: {
      title,
      kind: input.kind,
      held_on: input.heldOn,
      start: start || null,
      end: end || null,
      place: text(input.place, PLACE_MAX),
      confidential: Boolean(input.confidential),
      guests: (input.guests ?? []).filter((g) => UUID.test(g)).slice(0, PEOPLE_MAX),
      items,
    },
  });
  if (error) return { error: said(error) };
  refresh();
  return { id: data as string };
}

export async function deleteMeeting(meetingId: string): Promise<ActionResult> {
  if (!(await manager()) || !id(meetingId)) return fail("You can't do this.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("md_meeting_delete", { p_id: meetingId });
  return error ? fail(said(error)) : ok("Deleted.");
}

export async function addItem(meetingId: string, title: string, topicId: string | null): Promise<ActionResult> {
  const clean = text(title, ITEM_MAX);
  if (!(await manager()) || !id(meetingId)) return fail("You can't do this.");
  if (!clean) return fail("Write the topic.");
  return run("md_item_add", { p_meeting: meetingId, p_title: clean, p_topic: id(topicId) }, "Added.");
}

export async function removeItem(itemId: string): Promise<ActionResult> {
  if (!(await manager()) || !id(itemId)) return fail("You can't do this.");
  return run("md_item_remove", { p_item: itemId }, "Removed.");
}

export async function moveItem(itemId: string, direction: -1 | 1): Promise<ActionResult> {
  if (!(await manager()) || !id(itemId)) return fail("You can't do this.");
  return run("md_item_move", { p_item: itemId, p_direction: direction === -1 ? -1 : 1 }, "Moved.");
}

/** The notes of one item, saved as the person writes: no reload, so nothing on screen moves. */
export async function saveNotes(itemId: string, notes: string): Promise<ActionResult> {
  if (!(await manager()) || !id(itemId)) return fail("You can't do this.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("md_item_notes", { p_item: itemId, p_notes: String(notes ?? "").slice(0, NOTES_MAX) });
  return error ? fail(said(error)) : ok("Saved.");
}

export async function startMinutes(meetingId: string): Promise<ActionResult> {
  if (!(await manager()) || !id(meetingId)) return fail("You can't do this.");
  return run("md_meeting_start", { p_id: meetingId }, "Write the notes under each item.");
}

export async function setAttendance(meetingId: string, userId: string, attendance: "present" | "apologies" | null): Promise<ActionResult> {
  if (!(await manager()) || !id(meetingId) || !id(userId)) return fail("You can't do this.");
  return run("md_meeting_attendance", { p_meeting: meetingId, p_user: userId, p_attendance: attendance }, "Saved.");
}

export async function shareMinutes(meetingId: string): Promise<ActionResult> {
  if (!(await manager()) || !id(meetingId)) return fail("You can't do this.");
  return run("md_meeting_share", { p_id: meetingId }, "Shared. Who was invited reads them from their Calendar.");
}

export async function addLaterNote(meetingId: string, note: string): Promise<ActionResult> {
  const clean = text(note, 2000);
  if (!(await manager()) || !id(meetingId)) return fail("You can't do this.");
  if (!clean) return fail("Write the note.");
  return run("md_meeting_addition", { p_id: meetingId, p_text: clean }, "Added under the minutes.");
}

/**
 * Puts the meeting in the Calendar of who is invited and emails them a link to it. The agenda is not in the email: the
 * page of the link always shows the latest one (Irene, 13/12/2026). Pressed again, it sends it again.
 */
export async function sendInvitation(meetingId: string): Promise<ActionResult> {
  const me = await manager();
  if (!me || !id(meetingId)) return fail("You can't do this.");
  const [meeting, people] = await Promise.all([readMeeting(meetingId), readAttendees(meetingId)]);
  if (!meeting) return fail("Meeting not found.");
  // The organiser is always one of the people: somebody else is needed.
  if (people.length < 2) return fail("Nobody is invited yet: use “Edit details”.");
  const supabase = await createClient();
  const invited = await supabase.rpc("md_meeting_invite", { p_id: meetingId });
  if (invited.error) return fail(said(invited.error));
  refresh();
  // Without the address of the app the email would have no link, which is all it is for.
  if (!siteUrl()) return ok("It is in their Calendar. The email was not sent: NEXT_PUBLIC_SITE_URL is missing.");
  const { data, error } = await supabase.rpc("md_meeting_emails", { p_id: meetingId });
  if (error) return ok("It is in their Calendar. The email could not be prepared.");
  const day = new Intl.DateTimeFormat("en-AU", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${meeting.heldOn}T12:00:00Z`),
  );
  const subject = `${me.service.name}: invitation to ${meeting.title}`;
  const content: EmailContent = {
    from: me.service.name,
    title: meeting.title,
    intro: `${meeting.createdByName || me.profile?.fullName || me.service.name} invites you to a meeting.`,
    facts: [
      { label: "When", value: day },
      { label: "Time", value: timeText(meeting.start, meeting.end) },
      { label: "Where", value: meeting.place },
    ],
    button: { label: "See the agenda and answer", href: `${siteUrl()}/calendar/meetings/${meetingId}` },
    note: "The agenda there is always the latest one. You can add your points until the meeting starts.",
  };
  // The email provider refuses a key it has seen with other words, and does not send twice with the same key (for
  // 24 h): so the key carries the words and the minute, which only stops a repeat of the same email within a minute.
  const words = createHash("sha256").update(JSON.stringify([subject, content])).digest("hex").slice(0, 12);
  const result = await emailEach((data ?? []) as string[], subject, content, `agenda-${meetingId}-${words}-${Math.floor(Date.now() / 60_000)}`);
  return ok(`It is in their Calendar. ${result.said}`);
}

/** Who was invited adds a point to the agenda, or takes one of theirs off: no menu needed (public.md_agenda_*). */
export async function addAgendaPoint(meetingId: string, title: string): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!me?.service || !hasAuth(me, AUTH.CALENDAR) || !id(meetingId)) return fail("You can't do this.");
  const clean = text(title, ITEM_MAX);
  if (!clean) return fail("Write the point.");
  return run("md_agenda_add", { p_meeting: meetingId, p_title: clean }, "Added to the agenda.");
}

export async function removeAgendaPoint(itemId: string): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!me?.service || !hasAuth(me, AUTH.CALENDAR) || !id(itemId)) return fail("You can't do this.");
  return run("md_agenda_remove", { p_item: itemId }, "Removed.");
}

export async function addTopic(title: string): Promise<ActionResult> {
  const clean = text(title, ITEM_MAX);
  if (!(await manager())) return fail("You can't do this.");
  if (!clean) return fail("Write the topic.");
  return run("md_topic_add", { p_title: clean }, "Kept for a meeting.");
}

export async function removeTopic(topicId: string): Promise<ActionResult> {
  if (!(await manager()) || !id(topicId)) return fail("You can't do this.");
  return run("md_topic_remove", { p_id: topicId }, "Removed.");
}

export async function saveStandardItems(kind: string, items: string[]): Promise<ActionResult> {
  if (!(await manager())) return fail("You can't do this.");
  if (!isMeetingKind(kind)) return fail("Choose the type.");
  const clean = (items ?? []).map((i) => text(i, ITEM_MAX)).filter(Boolean).slice(0, 20);
  return run("md_type_save", { p_kind: kind, p_items: clean }, "Saved. It applies to the meetings you make from now on.");
}

// ---------- actions ----------

export async function saveAction(input: {
  id?: string;
  title: string;
  assignees: string[];
  due: string;
  decisionId?: string;
  meetingId?: string;
  itemId?: string;
}): Promise<ActionResult> {
  if (!(await manager())) return fail("You can't do this.");
  const title = text(input.title, ACTION_MAX);
  const assignees = (input.assignees ?? []).filter((a) => UUID.test(a)).slice(0, PEOPLE_MAX);
  if (!title) return fail("Write what has to be done.");
  if (!assignees.length) return fail("Choose who does it.");
  if (input.due && !isDay(input.due)) return fail("The date is not right.");
  return run(
    "md_action_save",
    {
      p_id: id(input.id),
      p_title: title,
      p_assignees: assignees,
      p_due: input.due || null,
      p_decision: id(input.decisionId),
      p_meeting: id(input.meetingId),
      p_item: id(input.itemId),
    },
    "Saved. It is in their To do.",
  );
}

/** Who has the action marks it done, even without the menu; who has the menu too. */
export async function setActionDone(actionId: string, done: boolean): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!me?.service || !id(actionId)) return fail("You can't do this.");
  return run("md_action_done", { p_id: actionId, p_done: Boolean(done) }, done ? "Done." : "Open again.");
}

export async function deleteAction(actionId: string): Promise<ActionResult> {
  if (!(await manager()) || !id(actionId)) return fail("You can't do this.");
  return run("md_action_delete", { p_id: actionId }, "Deleted.");
}
