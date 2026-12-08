// Where a person stands with a course: assigned, half done, completed, to be renewed (docs/base-cursos.md; Irene,
// 07/11/2026: valid until = day completed + renewal period). Pure. "Valid until" is never stored: it is worked out
// with the renewal the course has now, so changing it changes every certificate at once.

/** One time a person takes a course (table course_enrolments). The completed ones are the certificates. */
export type Enrolment = {
  id: string;
  courseId: string;
  userId: string;
  versionId: string | null;
  title: string;
  dueOn: string | null;
  startedAt: string | null;
  percent: number;
  completedOn: string | null;
  createdAt: string;
  /** Who assigned it by hand; null when the person started it or the system renewed it. */
  assignedBy: string | null;
};

export const ENROLMENT_COLUMNS =
  "id, course_id, user_id, version_id, title, due_on, started_at, percent, completed_on, created_at, assigned_by";

export type EnrolmentRow = {
  id: string;
  course_id: string;
  user_id: string;
  version_id: string | null;
  title: string;
  due_on: string | null;
  started_at: string | null;
  percent: number;
  completed_on: string | null;
  created_at: string;
  assigned_by: string | null;
};

export const toEnrolment = (r: EnrolmentRow): Enrolment => ({
  id: r.id,
  courseId: r.course_id,
  userId: r.user_id,
  versionId: r.version_id,
  title: r.title,
  dueOn: r.due_on,
  startedAt: r.started_at,
  percent: r.percent,
  completedOn: r.completed_on,
  createdAt: r.created_at,
  assignedBy: r.assigned_by,
});

export type Status = "assigned" | "progress" | "overdue" | "completed" | "expiring" | "expired";

export const STATUS: Record<Status, { label: string; tone: "neutral" | "accent" | "ok" | "warn" | "bad" }> = {
  assigned: { label: "Not started", tone: "neutral" },
  progress: { label: "In progress", tone: "accent" },
  overdue: { label: "Overdue", tone: "bad" },
  completed: { label: "Completed", tone: "ok" },
  expiring: { label: "Renew soon", tone: "warn" },
  expired: { label: "Expired", tone: "bad" },
};

/** From how long before it expires a course can be taken again, and is assigned again if it is compulsory. */
export const RENEW_DAYS = 60;

/**
 * How long a course lasts and how early it is asked again. For a service they come from Training > What we ask for
 * (Irene, 08/12/2026: "lo obligatorio en training"); a course nobody asks for keeps its own renewal, if it has one.
 */
export type CourseRules = { renewalMonths: number | null; daysBefore: number };

export const NO_RULES: CourseRules = { renewalMonths: null, daysBefore: RENEW_DAYS };

/** Months later, on the same day or the last of that month (31 January + 1 month = 28 February). */
export function addMonths(day: string, months: number): string {
  const [y, m, d] = day.split("-").map(Number);
  const target = m - 1 + months;
  const lastDay = new Date(Date.UTC(y, target + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, target, Math.min(d, lastDay))).toISOString().slice(0, 10);
}

export const validUntil = (completedOn: string, renewalMonths: number | null) =>
  renewalMonths ? addMonths(completedOn, renewalMonths) : null;

const daysFrom = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

export type Standing = {
  /** null: nothing yet (not assigned, never opened). */
  status: Status | null;
  /** The time being taken now. */
  open: Enrolment | null;
  /** The last time it was completed. */
  last: Enrolment | null;
  validUntil: string | null;
  /** May start it again (it is about to expire, or has). */
  mayRenew: boolean;
};

/** `rows`: every time ONE person took ONE course. */
export function standingOf(
  rows: Enrolment[],
  renewalMonths: number | null,
  today: string,
  renewDays: number = RENEW_DAYS,
): Standing {
  const open = rows.find((r) => r.completedOn === null) ?? null;
  const last =
    rows
      .filter((r) => r.completedOn !== null)
      .sort((a, b) => b.completedOn!.localeCompare(a.completedOn!) || b.createdAt.localeCompare(a.createdAt))[0] ?? null;
  const until = last ? validUntil(last.completedOn!, renewalMonths) : null;
  const status: Status | null = open
    ? open.dueOn && open.dueOn < today
      ? "overdue"
      : open.startedAt
        ? "progress"
        : "assigned"
    : last
      ? !until
        ? "completed"
        : until < today
          ? "expired"
          : daysFrom(today, until) <= renewDays
            ? "expiring"
            : "completed"
      : null;
  return { status, open, last, validUntil: until, mayRenew: status === "expiring" || status === "expired" };
}

/**
 * Two kinds for a person (Irene, 08/12/2026: "que sepa que tiene que hacerlo sí o sí, el resto son opcionales"):
 * COMPULSORY and optional, and why: their role asks for it, or somebody assigned it. Only an assignment can be taken away.
 */
export function typeOf({ byRole, assigned }: { byRole: boolean; assigned: boolean }): string {
  const why = [byRole && "role", assigned && "assigned"].filter(Boolean).join(", ");
  return why ? `Compulsory (${why})` : "Optional";
}
