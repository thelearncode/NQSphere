import { addDays, addMonthsTo } from "@/lib/calendar/days";

// Check-ins of the Growth Plan (docs/base-growth-plan.md, point 4; step 2). Each one is an appointment of Calendar between
// the coordinator and the educator; after it, both write the notes in the plan. The service fixes how often (the flow:
// checkInMonths). Pure data and rules: used by the server, the plan page and To do.

/** A check-in as the plan shows it. `date` is the day of the appointment (or the day it was held, if it was logged). */
export type CheckIn = {
  id: string;
  /** null = logged after the fact, or the appointment was deleted after it was held. */
  appointmentId: string | null;
  /** YYYY-MM-DD. */
  date: string;
  /** "HH:MM", null = all day or logged. */
  startTime: string | null;
  endTime: string | null;
  place: string;
  /** It happened: the coordinator marked it, or logged it. */
  held: boolean;
  /** What the educator answered to the invitation; null when it was logged (no appointment). */
  educatorAnswer: "waiting" | "accepted" | "declined" | null;
  /** The person logged in made the appointment: only they can change its day (the rule of Calendar). */
  mine: boolean;
  /** Who made the appointment ("" when it was logged). */
  organiser: string;
};

/** How many days ahead the next check-in counts as "coming up" in To do. */
export const SOON_DAYS = 14;

export type CheckInState =
  /** The plan is not agreed yet: the check-ins count from the agreement. */
  | "not_agreed"
  /** One is planned for today or later. */
  | "scheduled"
  /** One is planned and its day has passed without being marked as held. */
  | "confirm"
  /** The next one is not due yet. */
  | "ok"
  /** Due in the next SOON_DAYS days, nothing planned. */
  | "soon"
  /** Due date passed, nothing planned. */
  | "late";

export type CheckInStatus = { state: CheckInState; dueOn: string | null };

/**
 * Where the check-ins of a plan stand. The next one is due `months` after the last one held, or after the first agreement
 * if none was held yet. A planned one (in Calendar) takes the warning away until its day passes.
 */
export function checkInStatus(input: {
  months: number;
  agreedOn: string | null;
  checkIns: Pick<CheckIn, "date" | "held">[];
  today: string;
}): CheckInStatus {
  const { months, agreedOn, checkIns, today } = input;
  const planned = checkIns.filter((c) => !c.held).sort((a, b) => a.date.localeCompare(b.date));
  const upcoming = planned.find((c) => c.date >= today);
  if (upcoming) return { state: "scheduled", dueOn: upcoming.date };
  const passed = planned[planned.length - 1];
  if (passed) return { state: "confirm", dueOn: passed.date };
  const lastHeld = checkIns
    .filter((c) => c.held)
    .reduce<string | null>((m, c) => (m === null || c.date > m ? c.date : m), null);
  const base = lastHeld ?? agreedOn;
  if (!base) return { state: "not_agreed", dueOn: null };
  const dueOn = addMonthsTo(base, months);
  if (dueOn < today) return { state: "late", dueOn };
  if (dueOn <= addDays(today, SOON_DAYS)) return { state: "soon", dueOn };
  return { state: "ok", dueOn };
}
