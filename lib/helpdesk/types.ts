import type { StoredFile } from "@/lib/files/upload";

// Helpdesk (docs/base-helpdesk.md, design decided by Irene on 05/12/2026). Shared by the server and the screens.

export type HdStatus = "new" | "in_progress" | "waiting" | "resolved" | "closed";
export type HdPriority = "low" | "normal" | "high" | "critical";
/** What a ticket is for the person: she asked, it reaches her (or she sees every ticket), or she is NQSphere support. */
export type HdAccess = "requester" | "handler" | "support";
/** Where a ticket of a type goes (Irene, 05/12/2026: "Sí, por tipo"). */
export type GoesTo = "coordinator" | "office" | "nqsphere";

export const PRIORITIES: { key: HdPriority; label: string }[] = [
  { key: "low", label: "Low" },
  { key: "normal", label: "Normal" },
  { key: "high", label: "High" },
  { key: "critical", label: "Critical" },
];
export const PRIORITY_LABEL: Record<HdPriority, string> = { low: "Low", normal: "Normal", high: "High", critical: "Critical" };

export const GOES_TO: { key: GoesTo; label: string; hint: string }[] = [
  { key: "coordinator", label: "Their coordinator", hint: "The coordinator of the educator in The Team. Without one, the service office." },
  { key: "office", label: "Service office", hint: "Who sees every ticket of the service (the Service Admin)." },
  { key: "nqsphere", label: "NQSphere support", hint: "The NQSphere team. Only the Service Admin can choose these types." },
];
export const GOES_TO_LABEL: Record<GoesTo, string> = {
  coordinator: "Their coordinator",
  office: "Service office",
  nqsphere: "NQSphere support",
};

const firstName = (name: string) => name.trim().split(/\s+/)[0] || name;

/** The status as the person reads it: "Waiting for you" for who asked, "Waiting for Sarah" for who handles it. */
export function statusText(status: HdStatus, access: HdAccess, requesterName: string): string {
  switch (status) {
    case "new":
      return "New";
    case "in_progress":
      return "In progress";
    case "waiting":
      return access === "requester" ? "Waiting for you" : `Waiting for ${firstName(requesterName)}`;
    case "resolved":
      return "Resolved";
    case "closed":
      return "Closed";
  }
}

export const STATUS_TONE: Record<HdStatus, "neutral" | "accent" | "ok" | "warn" | "bad"> = {
  new: "accent",
  in_progress: "warn",
  waiting: "warn",
  resolved: "ok",
  closed: "neutral",
};
export const PRIORITY_TONE: Record<HdPriority, "neutral" | "accent" | "ok" | "warn" | "bad"> = {
  low: "neutral",
  normal: "neutral",
  high: "warn",
  critical: "bad",
};

/** Open = still to do (New, In progress, Waiting); Resolved = Resolved and Closed. */
export const isOpen = (s: HdStatus) => s === "new" || s === "in_progress" || s === "waiting";

/** The folder of the bucket for the files of Helpdesk (lib/files/upload.ts). */
export const helpdeskFolder = (serviceId: string) => `${serviceId}/helpdesk/`;

export const MAX_TICKET_FILES = 5;
export const SUBJECT_MAX = 150;
export const BODY_MAX = 5000;

/** ?new=app-problem opens the new ticket window with "Problem with the app" chosen (from Got a Good Idea?). */
export const NEW_APP_PROBLEM = "app-problem";
export const APP_PROBLEM_TYPE = "problem with the app";

/** The address of a ticket: HD-0028 in a service; its id for NQSphere support, who sees every service. */
export const ticketHref = (t: { id: string; code: string; access: HdAccess }) =>
  t.access === "support" ? `/helpdesk/${t.id}` : `/helpdesk/${t.code}`;

export type TicketRow = {
  id: string;
  code: string;
  serviceName: string;
  subject: string;
  typeName: string;
  goesTo: GoesTo;
  /** Who has it now, or where it went: "Anna Lee", "Service office". */
  goesToLabel: string;
  requesterName: string;
  requesterRole: string;
  writtenByName: string | null;
  status: HdStatus;
  priority: HdPriority;
  assignedTo: string | null;
  assignedName: string | null;
  lastAt: string;
  createdAt: string;
  access: HdAccess;
  /** Hers to answer: she has it, or it reaches her and nobody has taken it. */
  toHandle: boolean;
  isNew: boolean;
};

export type HdType = {
  id: string;
  name: string;
  roleCodes: string[];
  goesTo: GoesTo;
  archived: boolean;
  tickets: number;
  /** One of her roles can choose it. */
  mine: boolean;
};

export type TicketMessage = {
  id: string;
  kind: "message" | "note" | "event";
  authorId: string | null;
  authorName: string;
  authorRole: string;
  body: string;
  files: (StoredFile & { url: string | null })[];
  createdAt: string;
};

export type TicketView = {
  id: string;
  code: string;
  serviceId: string;
  serviceName: string;
  subject: string;
  typeName: string;
  goesTo: GoesTo;
  receivers: string;
  requesterId: string | null;
  requesterName: string;
  requesterRole: string;
  requesterIsParent: boolean;
  writtenByName: string | null;
  aboutName: string | null;
  priority: HdPriority;
  status: HdStatus;
  assignedTo: string | null;
  assignedName: string | null;
  resolvedAt: string | null;
  createdAt: string;
  access: HdAccess;
  messages: TicketMessage[];
};

export type Candidate = { id: string; name: string; role: string };
export type Family = { id: string; name: string };
export type RoleOption = { code: string; name: string };
