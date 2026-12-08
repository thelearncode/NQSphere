import type { Answers, FieldDef, FormContent } from "@/lib/forms/types";

// Family feedback of the Growth Plan (docs/base-growth-plan.md, point 5; Irene, 06/12/2026). Helen (the coordinator) sends the
// educator's parents an email with a link to a form; what they answer comes into the plan, to Helen first. Helen decides what
// the educator sees. Pure data and rules: used by the server, the plan page and the public page.

/** A parent of the educator's children that can be asked (lib/growth/feedback-read.ts). */
export type FamilyContact = {
  contactId: string;
  name: string;
  /** null = no email: shown switched off ("Ask in person"). */
  email: string | null;
  /** First names of their children with this educator. */
  children: string[];
};

/** One parent in one round, as the coordinator sees it. */
export type FeedbackRequest = {
  id: string;
  contactName: string;
  email: string;
  sentAt: string | null;
  sendError: string | null;
  answeredAt: string | null;
  answers: Answers | null;
  /** The parent ticked "may also see my name". */
  mayName: boolean;
  /** The coordinator lets the educator see the name (only if mayName). */
  nameVisible: boolean;
  /** When the coordinator shared this answer with the educator (Irene, 07/12/2026: one answer at a time); null = not shared. */
  sharedAt: string | null;
};

export type FeedbackRound = {
  id: string;
  status: "open" | "closed";
  /** YYYY-MM-DD. */
  closesOn: string;
  createdAt: string;
  createdByName: string;
  subject: string;
  body: string;
  /** The copy of the form this round was sent with. */
  form: FormContent;
  closedAt: string | null;
  requests: FeedbackRequest[];
};

/** One answer the coordinator shared with the educator: nothing but this (the database filters it). */
export type SharedFeedback = {
  id: string;
  roundId: string;
  /** When the round was asked. */
  askedAt: string;
  sharedAt: string;
  sharedBy: string;
  /** The questions of the round it came from. */
  form: FormContent;
  /** null = the parent stays unnamed. */
  name: string | null;
  answers: Answers;
};

export const MESSAGE_LIMITS = { subject: 150, body: 3000 } as const;
export const CLOSES_IN_DAYS = 14;

/** The message of NQSphere (Irene can change it in the code; the service and each coordinator can have their own). */
export const BASE_MESSAGE = {
  subject: "{coordinator} would like your feedback about {educator}",
  body:
    "Hello, I am {coordinator} from {service}. I would like to know what you think about {educator}. " +
    "It takes about 3 minutes and helps {educator} keep growing in their work. Please answer by {closing date}. Thank you!",
};

/** The words that change in a message. */
export const PLACEHOLDERS = ["{educator}", "{coordinator}", "{service}", "{closing date}"] as const;

export function fillMessage(
  text: string,
  vars: { educator: string; coordinator: string; service: string; closingDate: string },
): string {
  return text
    .replaceAll("{educator}", vars.educator)
    .replaceAll("{coordinator}", vars.coordinator)
    .replaceAll("{service}", vars.service)
    .replaceAll("{closing date}", vars.closingDate);
}

/** The questions of a form, in order. */
export const fieldsOf = (content: FormContent): FieldDef[] => content.sections.flatMap((s) => s.fields);
