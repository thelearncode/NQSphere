import "server-only";
import { addDays } from "@/lib/calendar/days";
import { formatDate } from "@/lib/date-format";
import { readActions, readDecisions, readMeetings } from "@/lib/meetings/read";
import { BASE_PATH } from "@/lib/meetings/types";
import type { TodoProvider } from "@/lib/todo/provider";
import type { TodoItem } from "@/lib/todo/types";

// To do of Meetings and Decisions (docs/base-reuniones.md):
//   - Everyone with an action: one row each, from 30 days before (red once overdue). It belongs to the Calendar, so who
//     has no menu Meetings and Decisions gets it too.
//   - Who has the menu: their unfinished decisions, their invitations not sent, their minutes not shared and the
//     decisions to review.

export const myActionsTodo: TodoProvider = {
  key: "my-actions",
  entryKey: "calendar",
  forPerson: { how: "as-her", href: (_item, p) => `/master-data/the-team/${p.id}` },
  async load({ user, today, timeZone }) {
    if (!user.service) return [];
    const soon = addDays(today, 30);
    return (await readActions({ assignee: user.id }))
      .filter((a) => !a.doneAt && (!a.due || a.due <= soon))
      .map(
        (a): TodoItem => ({
          id: `my-actions:${a.id}`,
          urgency: a.due && a.due < today ? "red" : "orange",
          title: a.title,
          detail: a.due ? `Your action · by ${formatDate(a.due, user.profile.dateFormat, timeZone)}` : "Your action",
          action: "Open",
          href: "/calendar/actions",
          due: a.due ?? undefined,
        }),
      );
  },
};

export const meetingsTodo: TodoProvider = {
  key: "meetings",
  entryKey: "meetings-and-decisions",
  async load({ user, today }) {
    if (!user.service) return [];
    const [decisions, meetings] = await Promise.all([readDecisions(user.service.id), readMeetings(user.service.id)]);
    const rows: TodoItem[] = [];

    const drafts = decisions.filter((d) => !d.saved && d.createdBy === user.id);
    if (drafts.length) {
      rows.push({
        id: "meetings:drafts",
        urgency: "orange",
        title: drafts.length === 1 ? "Finish recording a decision" : `Finish recording ${drafts.length} decisions`,
        detail: drafts[0].title,
        action: "Complete",
        href: BASE_PATH,
        count: drafts.length,
      });
    }

    for (const m of meetings) {
      // A meeting still to come that nobody has been told about (red from a week before).
      if (m.status === "agenda" && !m.invitedAt && m.createdBy === user.id && m.heldOn >= today) {
        rows.push({
          id: `meetings:invite-${m.id}`,
          urgency: m.heldOn <= addDays(today, 7) ? "red" : "orange",
          title: "Send the invitation",
          detail: m.title,
          action: "Open",
          href: `${BASE_PATH}/meetings/${m.id}`,
          due: m.heldOn,
        });
      }
      if (m.status === "shared" || m.createdBy !== user.id || m.heldOn >= today) continue;
      rows.push({
        id: `meetings:minutes-${m.id}`,
        urgency: m.heldOn < addDays(today, -14) ? "red" : "orange",
        title: "Finish and share the minutes",
        detail: m.title,
        action: "Open",
        href: `${BASE_PATH}/meetings/${m.id}`,
        due: m.heldOn,
      });
    }

    const replaced = new Set(decisions.filter((d) => d.saved && d.replaces).map((d) => d.replaces));
    const soon = addDays(today, 14);
    const review = decisions.filter((d) => d.saved && !replaced.has(d.id) && d.reviewOn && d.reviewOn <= soon);
    if (review.length) {
      rows.push({
        id: "meetings:review",
        urgency: review.some((d) => d.reviewOn! < today) ? "red" : "orange",
        title: `${review.length} ${review.length === 1 ? "decision" : "decisions"} to review`,
        detail: review[0].title,
        action: "Review",
        href: review.length === 1 ? `${BASE_PATH}/decisions/${review[0].id}` : BASE_PATH,
        count: review.length,
      });
    }
    return rows;
  },
};
