// Growth Plan (People; docs/base-growth-plan.md, Irene, 06/12/2026): the purpose is that an educator assesses their own
// practice, makes an improvement plan with their coordinator, and follows it up. One plan per educator at a time, with
// no fixed period: it starts and, when the coordinator closes it, it is closed.
// Pure data: used by the server and by the screens.

import type { FileAnswer } from "@/lib/forms/types";

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type PlanStatus = "open" | "closed";

/** draft: taken from the self-assessment, not worked on yet. Dropped goals stay in the plan, struck through. */
export type GoalStatus = "draft" | "active" | "achieved" | "dropped";

export const GOAL_STATUS_LABEL: Record<
  GoalStatus,
  { label: string; tone: "neutral" | "accent" | "ok" | "warn" | "bad" }
> = {
  draft: { label: "Draft", tone: "neutral" },
  active: { label: "In progress", tone: "accent" },
  achieved: { label: "Achieved", tone: "ok" },
  dropped: { label: "Dropped", tone: "bad" },
};

/**
 * suggested: the coordinator proposed it and the educator has not answered; declined stays visible, with its note.
 * stuck: it is on but it does not move (set in a check-in; Irene, 06/12/2026, follow-up of actions).
 */
export type ActionStatus = "suggested" | "todo" | "done" | "declined" | "stuck";

export type PlanCoordinator = { id: string; name: string };

export type Plan = {
  id: string;
  educatorId: string;
  educatorName: string;
  coordinators: PlanCoordinator[];
  /** YYYY-MM-DD. */
  startedOn: string;
  closedOn: string | null;
  /** The day the coordinator opened the closing review; null = not started. A closed plan keeps it. */
  closingStartedOn: string | null;
  status: PlanStatus;
  /** The self-assessment has been saved at least once. */
  selfDone: boolean;
  /** Goals of the plan, the dropped ones not counted, and how many are achieved. */
  goalsTotal: number;
  goalsAchieved: number;
  updatedAt: string;
};

/** The course an action is about, with how far the educator is. */
export type ActionCourse = {
  id: string;
  title: string;
  /** false: the service no longer has it. */
  available: boolean;
  percent: number;
  completedOn: string | null;
  certificateId: string | null;
};

export type GoalAction = {
  course?: ActionCourse;
  id: string;
  goalId: string;
  title: string;
  status: ActionStatus;
  dueOn: string | null;
  doneOn: string | null;
  /** Who proposed it, when it was not the educator (the coordinator's suggestion). */
  suggestedBy: string | null;
  suggestedByName: string | null;
};

export type Goal = {
  id: string;
  planId: string;
  title: string;
  /** QA1 to QA7, when it comes from a quality area. */
  area: string | null;
  /** The question of the self-assessment it came from. */
  sourceKey: string | null;
  status: GoalStatus;
  dueOn: string | null;
  createdAt: string;
  /** It comes from an unfinished goal of the previous plan (carried over when this plan started). */
  carried: boolean;
  /** Ticked to go into the next plan, chosen in the closing review. */
  carry: boolean;
  actions: GoalAction[];
};

export type Note = {
  id: string;
  planId: string;
  /** null = a note of the whole plan. */
  goalId: string | null;
  /** The check-in it was written after; null = not about a check-in. */
  checkInId: string | null;
  /** The action it is an update of (written in a check-in or from the action); such a note has no goal of its own. */
  actionId: string | null;
  /** Evidence: files attached to the note (training certificates, reflections, photos). */
  files: FileAnswer[];
  authorId: string;
  authorName: string;
  body: string;
  createdAt: string;
};

/**
 * The agreement of the plan (docs/base-growth-plan.md, point 4): the educator signs when they send it, the coordinator when
 * they accept it. Every round is kept: changes requested or rejected stay in the history.
 */
export type AgreementStatus = "waiting" | "agreed" | "changes_requested" | "rejected" | "withdrawn";

export const AGREEMENT_STATUS_LABEL: Record<
  AgreementStatus,
  { label: string; tone: "neutral" | "accent" | "ok" | "warn" | "bad" }
> = {
  waiting: { label: "Waiting for agreement", tone: "accent" },
  agreed: { label: "Agreed", tone: "ok" },
  changes_requested: { label: "Changes requested", tone: "warn" },
  rejected: { label: "Rejected", tone: "bad" },
  withdrawn: { label: "Withdrawn", tone: "neutral" },
};

/** What was agreed about one goal: the goals are what asks for a new agreement when they change. */
export type AgreedGoal = {
  id: string;
  title: string;
  dueOn: string | null;
  actions: { title: string; dueOn: string | null }[];
};

export type Agreement = {
  id: string;
  number: number;
  status: AgreementStatus;
  sentAt: string;
  educatorName: string;
  /** The drawing, as a PNG data URL. */
  educatorSignature: string | null;
  decidedByName: string | null;
  decidedAt: string | null;
  comment: string | null;
  coordinatorSignature: string | null;
  /** The goals as they were when it was sent. */
  goals: AgreedGoal[];
};

/** One side of the closing signature: who signed, when, and the drawing. */
export type ClosingSignature = {
  name: string;
  signedAt: string;
  image: string;
};

/** The closing review (docs/base-growth-plan.md, point 4): the educator signs first, then the coordinator signs and the plan closes. */
export type ClosingState = {
  educator: ClosingSignature | null;
  coordinator: ClosingSignature | null;
};

/** A plan with everything in it, for its page. */
export type PlanView = Plan & {
  goals: Goal[];
  notes: Note[];
  /** What the person logged in may do: the educator and their coordinators write; who only sees (SERVICE.ALL_DATA) reads. */
  canEdit: boolean;
  /** The person logged in is the educator of the plan. */
  mine: boolean;
  /** Every round of the agreement, the first first. */
  agreements: Agreement[];
  /** The goals are not the ones of the last agreement: it has to be agreed again, with signatures. */
  goalsChangedSinceAgreement: boolean;
  /** The person logged in may accept or send back the agreement that waits (their coordinator, not the educator). */
  canDecideAgreement: boolean;
  /** The day the first agreement was accepted (the check-ins count from it); null = not agreed yet. */
  agreedOn: string | null;
  closing: ClosingState;
  /** The person may start the next plan: this one is closed, they can change this educator, and there is no open plan. */
  canStartNext: boolean;
  /** The person coordinates this educator (or manages the team) and is not the educator: they ask the families and share, even once the plan is closed. */
  canManage: boolean;
  /** The service of the plan (the first folder of its files). */
  serviceId: string;
  /** path -> link (1 hour) of every file attached to a note: made after checking who may see the plan. */
  fileLinks: Record<string, string>;
  /** The courses an action can be about. */
  courseChoices: { value: string; label: string }[];
};

export const LIMITS = { title: 200, note: 3000 } as const;
