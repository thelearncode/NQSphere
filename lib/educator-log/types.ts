// The educator log (docs/base-notas-educadora.md, Irene 19-20/12/2026): what a coordinator knows about an educator.
// Notes and contacts stay with the coordinators; the to do goes to the educator. Pure: used by the server and the screens.

import type { StoredFile } from "@/lib/files/upload";

export const TITLE_MAX = 300;
export const BODY_MAX = 8000;
export const OUTCOME_MAX = 2000;
export const PHOTOS_MAX = 6;

/** Where the files of the log live inside the bucket of the service ("<service id>/educator-log/"). */
export const logFolder = (serviceId: string) => `${serviceId}/educator-log/`;

/**
 * Notes: note, situation, clarify, other (Irene, 20/12/2026: "other" is a note, a contact is very specific). Contacts:
 * email, call, meeting. notice and link are written by other menus
 * (Non-compliance, Compliance Visits, Home Assessments) when they are connected: they are already allowed in the table.
 */
export const KINDS = {
  note: "Note",
  situation: "Situation",
  clarify: "To clarify",
  email: "Email",
  call: "Phone call",
  meeting: "Meeting",
  other: "Other",
  notice: "Notice",
  link: "Link",
} as const;
export type Kind = keyof typeof KINDS;
export const isKind = (v: unknown): v is Kind => typeof v === "string" && v in KINDS;

/** What a person can write by hand in the Log panel. */
export const WRITABLE: Kind[] = ["note", "situation", "clarify", "email", "call", "meeting", "other"];
export const NOTE_KINDS: Kind[] = ["note", "situation", "clarify", "other"];
export const CONTACT_KINDS: Kind[] = ["email", "call", "meeting", "notice", "link"];
/** Notes that stop applying: closed with a check and an optional text, never deleted. To clarify has its own rule: it needs the outcome. */
export const CLOSABLE: Kind[] = ["note", "situation", "other"];
export const isNoteKind = (k: Kind) => NOTE_KINDS.includes(k);

export type Evidence = "none" | "optional" | "required";
export const EVIDENCE = { none: "No photo", optional: "Photo optional", required: "Photo required" } as const;
export const isEvidence = (v: unknown): v is Evidence => typeof v === "string" && v in EVIDENCE;

export type LogEntry = {
  id: string;
  educatorId: string;
  kind: Kind;
  title: string;
  body: string;
  /** YYYY-MM-DD. */
  happenedOn: string;
  confidential: boolean;
  /** clarify: open | clarified. situation: current | ended. */
  state: "open" | "clarified" | "current" | "ended" | null;
  outcome: string;
  resolvedByName: string;
  resolvedAt: string | null;
  untilOn: string | null;
  emailTo: string;
  linkLabel: string;
  linkHref: string;
  createdBy: string | null;
  createdByName: string;
  createdAt: string;
  archivedAt: string | null;
  archiveReason: string;
  /** Was it corrected? What it said before is kept. */
  corrected: boolean;
};

export type EducatorTask = {
  id: string;
  educatorId: string;
  educatorName: string;
  title: string;
  details: string;
  due: string | null;
  evidence: Evidence;
  photos: StoredFile[];
  doneAt: string | null;
  doneByName: string;
  doneComment: string;
  /** Where it comes from when it is not a coordinator (Non-compliance, later). */
  sourceLabel: string;
  sourceHref: string;
  createdBy: string | null;
  createdByName: string;
  createdAt: string;
};

export type EducatorOption = { id: string; name: string };
