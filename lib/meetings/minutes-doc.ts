// The minutes as they are read and as they go on paper. Pure: the same for who writes them and for who was invited.

import type { PaperDoc } from "@/components/meetings/print";
import type { ActionItem, Attendee, Decision, Meeting, MeetingItem, MinutesDoc } from "@/lib/meetings/types";

export function minutesDoc(
  meeting: Meeting,
  items: MeetingItem[],
  people: Attendee[],
  decisions: Decision[],
  actions: ActionItem[],
  { when, write }: { when: string; write: (d: string) => string },
): MinutesDoc {
  return {
    title: meeting.title,
    when,
    people,
    items: items.map((i) => ({
      id: i.id,
      title: i.title,
      detail: i.detail,
      notes: i.notes,
      decisions: decisions.filter((d) => d.saved && d.itemId === i.id).map((d) => ({ id: d.id, title: d.title, why: d.why })),
      actions: actions
        .filter((a) => a.itemId === i.id)
        .map((a) => ({ id: a.id, title: a.title, who: a.assigneeName, due: a.due ? write(a.due) : "", done: a.doneAt !== null })),
    })),
    additions: meeting.additions.map((a) => ({ ...a, at: write(a.at) })),
    shared: meeting.sharedAt ? `Shared by ${meeting.sharedByName} on ${write(meeting.sharedAt)}` : "",
  };
}

export const actionLine = (a: { title: string; who: string; due: string; done: boolean }) =>
  [a.title, a.who, a.due, a.done ? "done" : ""].filter(Boolean).join(" · ");

/** An agenda (nothing written yet) or the minutes, on paper. */
export function minutesPaper(service: string, doc: MinutesDoc, what: "Agenda" | "Minutes"): PaperDoc {
  const named = (attendance: Attendee["attendance"]) =>
    doc.people
      .filter((p) => p.attendance === attendance)
      .map((p) => p.name)
      .join(", ");
  const people =
    what === "Agenda"
      ? [`Invited: ${doc.people.map((p) => p.name).join(", ")}`]
      : [
          named("present") && `Present: ${named("present")}`,
          named("apologies") && `Apologies: ${named("apologies")}`,
        ].filter((l): l is string => Boolean(l));
  return {
    service,
    title: `${what}: ${doc.title}`,
    line: [doc.when, doc.shared].filter(Boolean).join(" · "),
    sections: [
      ...(people.length ? [{ title: "People", lines: people }] : []),
      ...doc.items.map((i, n) => ({
        title: `${n + 1}. ${i.title}`,
        lines:
          what === "Agenda"
            ? [i.detail]
            : [i.notes, ...i.decisions.map((d) => `Decision: ${d.title}\nWhy: ${d.why}`), ...i.actions.map((a) => `Action: ${actionLine(a)}`)],
      })),
      ...(doc.additions.length ? [{ title: "Added later", lines: doc.additions.map((a) => `${a.at}, ${a.by}: ${a.text}`) }] : []),
    ],
  };
}
