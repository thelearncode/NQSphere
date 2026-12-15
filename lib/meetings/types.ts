// Meetings and Decisions (docs/base-reuniones.md). The decision is the main thing: a meeting is only one of the ways it
// is made, so there is one list of decisions wherever they come from. Pure: used by the server and the screens.

import type { StoredFile } from "@/lib/files/upload";

export const BASE_PATH = "/governance/meetings-and-decisions";

export const TITLE_MAX = 300;
export const WHY_MAX = 4000;
export const EVIDENCE_MAX = 10000;
export const NOTES_MAX = 8000;
export const MEETING_TITLE_MAX = 120;
export const PLACE_MAX = 200;
export const ITEM_MAX = 150;
export const ACTION_MAX = 300;
export const PEOPLE_MAX = 50;
export const FILES_MAX = 5;

/** How a decision was made. */
export const HOWS = {
  meeting: "Meeting",
  email: "Email",
  phone: "Phone call",
  person: "In person",
  message: "Text or chat",
} as const;
export type How = keyof typeof HOWS;
export const isHow = (v: unknown): v is How => typeof v === "string" && v in HOWS;

export const TOPICS = [
  "Child safety",
  "Health and safety",
  "Educators",
  "Fees and families",
  "Programs",
  "Policies",
  "Operations",
  "Other",
] as const;

export const MEETING_KINDS = {
  educators: "Educators",
  coordination: "Coordination",
  management: "Management",
  other: "Other",
} as const;
export type MeetingKind = keyof typeof MEETING_KINDS;
export const isMeetingKind = (v: unknown): v is MeetingKind => typeof v === "string" && v in MEETING_KINDS;

/** The standard item whose card lists what is still open from earlier meetings of the same kind. */
export const LAST_ACTIONS_ITEM = "Actions from the last meeting";

/** The agenda a new meeting starts with, until the service writes its own (Meeting types). */
export const STANDARD_ITEMS: Record<MeetingKind, string[]> = {
  educators: [LAST_ACTIONS_ITEM, "Child safety", "Incidents and complaints", "Policies to review or just published"],
  coordination: [LAST_ACTIONS_ITEM, "Child safety", "Educators and home visits", "Incidents and complaints"],
  management: [LAST_ACTIONS_ITEM, "Child safety", "Compliance and risks", "Complaints", "Finance"],
  other: [LAST_ACTIONS_ITEM],
};

export type MeetingStatus = "agenda" | "minutes" | "shared";

/** A person of the service to choose in a list. */
export type TeamPerson = { id: string; name: string; role: string };

/** Who was on a call or in a conversation. Without id: somebody outside the team, only a name. */
export type Participant = { id: string | null; name: string };

export type Decision = {
  id: string;
  /** "D-26-014"; null while it is not finished. */
  number: string | null;
  title: string;
  why: string;
  how: How;
  topic: string;
  decidedOn: string | null;
  decidedBy: string | null;
  decidedByName: string;
  people: Participant[];
  evidence: string;
  files: StoredFile[];
  aboutId: string | null;
  aboutName: string;
  policyId: string | null;
  reviewOn: string | null;
  confidential: boolean;
  saved: boolean;
  replaces: string | null;
  meetingId: string | null;
  itemId: string | null;
  emailedAt: string | null;
  emailedTo: string;
  /** The actions of a decision not finished yet: they become real ones when it is saved. */
  draftActions: ActionDraft[];
  createdBy: string | null;
  createdByName: string;
  createdAt: string;
};

export type ActionDraft = { title: string; assignees: string[]; due: string };

export type ActionItem = {
  id: string;
  title: string;
  assignee: string | null;
  assigneeName: string;
  due: string | null;
  doneAt: string | null;
  doneByName: string;
  decisionId: string | null;
  meetingId: string | null;
  itemId: string | null;
};

export type Meeting = {
  id: string;
  appointmentId: string | null;
  title: string;
  kind: MeetingKind;
  heldOn: string;
  /** "HH:MM"; both null = no time. */
  start: string | null;
  end: string | null;
  place: string;
  status: MeetingStatus;
  confidential: boolean;
  sharedAt: string | null;
  sharedByName: string;
  /** When the invitation was sent; null while it is a draft only the organiser has in their Calendar. */
  invitedAt: string | null;
  additions: { text: string; by: string; at: string }[];
  createdBy: string | null;
  createdByName: string;
};

export type MeetingItem = { id: string; title: string; detail: string; notes: string; position: number };

export type Attendance = "present" | "apologies" | null;
export type Attendee = { id: string; name: string; attendance: Attendance };

/** The minutes as they are read: on screen once shared, from the Calendar of who was invited, and on paper. */
export type MinutesDoc = {
  title: string;
  /** "Tuesday 17/11/2026 · 18:00 – 19:30 · Koolanga office", already written for the reader. */
  when: string;
  people: Attendee[];
  items: {
    id: string;
    title: string;
    detail: string;
    notes: string;
    decisions: { id: string; title: string; why: string }[];
    actions: { id: string; title: string; who: string; due: string; done: boolean }[];
  }[];
  additions: { text: string; by: string; at: string }[];
  /** "Shared by Helen Clark on 18/11/2026"; empty while it is only an agenda. */
  shared: string;
};

/** The status of a saved decision; `replaced`: another one took its place. */
export type DecisionStanding = "draft" | "replaced" | "review" | "in_place";

export function standingOfDecision(d: Decision, replaced: boolean, today: string): DecisionStanding {
  if (!d.saved) return "draft";
  if (replaced) return "replaced";
  return d.reviewOn && d.reviewOn <= today ? "review" : "in_place";
}

export const isDay = (v: unknown): v is string =>
  typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T12:00:00Z`));

export const timeText = (start: string | null, end: string | null) => (start && end ? `${start} – ${end}` : "");
