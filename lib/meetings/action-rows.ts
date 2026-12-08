// An action as the list shows it, with where it comes from. Pure: the server builds the rows.

import { addDays } from "@/lib/calendar/days";
import { BASE_PATH, type ActionItem, type Decision, type Meeting } from "@/lib/meetings/types";

export type ActionRow = {
  id: string;
  title: string;
  who: string;
  /** YYYY-MM-DD. */
  due: string | null;
  dueText: string;
  late: "over" | "soon" | null;
  done: boolean;
  doneText: string;
  from: { label: string; href: string } | null;
};

export function actionRows(
  actions: ActionItem[],
  { today, write, decisions = [], meetings = [] }: { today: string; write: (d: string) => string; decisions?: Decision[]; meetings?: Meeting[] },
): ActionRow[] {
  const decision = new Map(decisions.map((d) => [d.id, d]));
  const meeting = new Map(meetings.map((m) => [m.id, m]));
  return actions.map((a) => {
    const d = a.decisionId ? decision.get(a.decisionId) : undefined;
    const m = a.meetingId ? meeting.get(a.meetingId) : undefined;
    return {
      id: a.id,
      title: a.title,
      who: a.assigneeName,
      due: a.due,
      dueText: a.due ? write(a.due) : "",
      late: !a.due ? null : a.due < today ? "over" : a.due <= addDays(today, 14) ? "soon" : null,
      done: a.doneAt !== null,
      doneText: a.doneAt ? `Done by ${a.doneByName} on ${write(a.doneAt)}` : "",
      from: m
        ? { label: `${m.title} · ${write(m.heldOn)}`, href: `${BASE_PATH}/meetings/${m.id}` }
        : d
          ? { label: `${d.number ?? "Decision"} · ${d.title}`.slice(0, 60), href: `${BASE_PATH}/decisions/${d.id}` }
          : null,
    };
  });
}
