import "server-only";
import type { CalendarSource } from "@/lib/calendar/source";
import { readActions, readDecisions } from "@/lib/meetings/read";
import { BASE_PATH } from "@/lib/meetings/types";

// The dates of Meetings and Decisions (docs/base-reuniones.md). The meetings themselves are appointments already.
// Each person sees only their own (Irene, 06/12/2026).

/** The day each of my actions is due. It belongs to the Calendar, so who has no menu gets it too. */
export const myActionDates: CalendarSource = {
  key: "my-actions",
  entryKey: "calendar",
  async load({ user }) {
    if (!user.service) return [];
    return (await readActions({ assignee: user.id }))
      .filter((a) => !a.doneAt && a.due)
      .map((a) => ({
        id: `my-actions:${a.id}`,
        kind: "due" as const,
        date: a.due!,
        title: a.title,
        from: "My actions",
        action: "Open",
        href: "/calendar/actions",
      }));
  },
};

/** The day I have to look again at a decision I took or wrote. */
export const decisionReviewDates: CalendarSource = {
  key: "decision-review",
  entryKey: "meetings-and-decisions",
  async load({ user }) {
    if (!user.service) return [];
    const decisions = await readDecisions(user.service.id);
    const replaced = new Set(decisions.filter((d) => d.saved && d.replaces).map((d) => d.replaces));
    return decisions
      .filter((d) => d.saved && d.reviewOn && !replaced.has(d.id) && (d.decidedBy === user.id || d.createdBy === user.id))
      .map((d) => ({
        id: `decision-review:${d.id}`,
        kind: "due" as const,
        date: d.reviewOn!,
        title: `Review: ${d.title}`,
        action: "Open",
        href: `${BASE_PATH}/decisions/${d.id}`,
      }));
  },
};
