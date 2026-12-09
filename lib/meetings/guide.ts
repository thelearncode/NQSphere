import type { Guide } from "@/lib/procedures/types";

// How Meetings and Decisions works, in plain words, for Governance > Procedures (docs/base-procedimientos.md; Irene,
// 09/12/2026). WHOEVER CHANGES MEETINGS AND DECISIONS CHANGES THIS TEXT IN THE SAME THREAD: a service that already
// published its procedure is told there is a change and decides.

const WHERE = "Governance > Meetings and Decisions";

export function meetingsGuide(): Guide {
  return {
    key: "decisions",
    title: "Meetings and Decisions",
    area: "Governance",
    intro: "How decisions are written down, with why they were made, whether they come from a meeting, an email or a call.",
    roles: ["SERVICE_ADMIN", "COORDINATOR"],
    steps: [
      {
        key: "record",
        title: "Record a decision",
        who: "Who has the menu",
        where: `${WHERE}, tab "Decisions"`,
        does: [
          'Press "Record a decision" and choose how it was made.',
          "Write what was decided, why, the date, who decided and the topic.",
          'Add actions, a review date or tick "Confidential" when it applies.',
          'In a hurry, press "Finish later": it waits in your To do.',
        ],
        then: "The decision gets its number.",
      },
      {
        key: "meeting",
        title: "Prepare and run a meeting",
        who: "Who has the menu",
        where: `${WHERE}, tab "Meetings"`,
        does: [
          'Press "New meeting", choose its type and invite people: it appears in their Calendar.',
          'Complete the agenda and press "Send the agenda".',
          'At the meeting, press "Start the minutes". Under each item, write notes, decisions and actions.',
        ],
        then: 'Press "Close and share": the minutes are locked and a later change is added as a note.',
      },
      {
        key: "actions",
        title: "Do the actions",
        who: "The person named in the action",
        where: "To do, Calendar, or the tab Actions",
        does: ["Do it and mark it as done."],
        then: "It leaves your To do.",
      },
      {
        key: "change",
        title: "Change or review a decision",
        who: "Who has the menu",
        where: "On the page of the decision",
        does: [
          'For a typo or a missing detail: "Correct a mistake".',
          'If what you decided has changed: "Replace with a new decision". Both stay linked.',
          'On its review date: "Reviewed, it stays".',
        ],
        then: "The history is never rewritten.",
      },
    ],
  };
}
