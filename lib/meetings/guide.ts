import type { Guide } from "@/lib/procedures/types";

// How Meetings and Decisions works, in plain words, for Governance > Procedures (docs/base-procedimientos.md; Irene,
// 09/12/2026). WHOEVER CHANGES MEETINGS AND DECISIONS CHANGES THIS TEXT IN THE SAME THREAD: a service that already
// published its procedure is told there is a change and decides.

const WHERE = "Governance > Meetings and Decisions";
const MANAGES = "Service Admin or Coordinator";

export function meetingsGuide(): Guide {
  return {
    key: "decisions",
    title: "Meetings and Decisions",
    area: "Governance",
    intro:
      "How the service writes down what it decides and why, whether it was decided in a meeting, by email or in a call, " +
      "and how what was decided gets done and is kept up to date.",
    roles: ["SERVICE_ADMIN", "COORDINATOR"],
    steps: [
      {
        key: "record",
        title: "Record a decision",
        why:
          "Months later nobody remembers why something was decided. Written with its reason, it can be explained to the team, a family or the regulator, and it is not argued again.",
        who: MANAGES,
        where: `${WHERE}, tab "Decisions"`,
        does: [
          'Press "Record a decision" and choose how it was made.',
          "Write what was decided, why, the date, who decided and the topic. Add actions and a review date when they apply.",
          "If it came by email: paste the email or attach it.",
          'If it was a call or in person and they should have it in writing: tick "Email them what was agreed". They get the decision and why, never your notes.',
          'If it is sensitive: tick "Confidential".',
          'If you are in a hurry: "Finish later". It waits in your To do.',
        ],
        then: "The decision gets its number.",
      },
      {
        key: "meeting",
        title: "Prepare and run a meeting",
        why: "A meeting with an agenda and minutes ends in decisions and actions with a name, not in a conversation each one remembers differently.",
        who: MANAGES,
        where: `${WHERE}, tab "Meetings"`,
        does: [
          'Press "New meeting", choose its type and invite people: it appears in their Calendar.',
          'Complete the agenda and press "Send the agenda".',
          'At the meeting, press "Start the minutes". Under each item, write notes, decisions and actions.',
          "If it is a Management meeting: it comes marked as Confidential; untick it if it is not.",
          "If something changes after the minutes are shared: add a note under them.",
        ],
        then: 'Press "Close and share": the minutes are locked. Its decisions are in the list of decisions.',
      },
      {
        key: "actions",
        title: "Do the actions",
        why: "A decision changes nothing until somebody does what it asks, by a date.",
        who: "The person named in the action",
        where: 'To do, Calendar ("My actions"), or the tab "Actions"',
        does: [
          "Do it and mark it as done.",
          "If you do not have the menu Meetings and Decisions: your action is still in your To do and your Calendar.",
        ],
        then: "It leaves your To do.",
      },
      {
        key: "change",
        title: "Change or review a decision",
        why: "The record must show what applied at each moment. That is why a decision is replaced and not rewritten.",
        who: MANAGES,
        where: "On the page of the decision",
        does: [
          'If it is a typo or a missing detail: "Correct a mistake". What it said before is kept.',
          'If what was decided has changed: "Replace with a new decision". Both stay linked.',
          'If its review date arrives and it still holds: "Reviewed, it stays".',
        ],
        then: "The history is never rewritten.",
      },
    ],
    // Three starts: a decision outside a meeting, a meeting, and a decision that changes or is due for review.
    flow: [
      {
        start: "A decision is taken outside a meeting",
        items: [
          { step: "record" },
          { ask: "Can you write it all now?", down: "Yes", side: "No", sideBox: '"Finish later": it waits in your To do', to: "end" },
          { ask: "Does somebody have to do something?", down: "Yes", side: "No", to: "end" },
          { step: "actions" },
        ],
      },
      {
        start: "A meeting is needed",
        items: [
          { step: "meeting" },
          { box: "Close and share the minutes" },
          { ask: "Did it leave actions?", down: "No", side: "Yes", sideBox: 'Each person does theirs: "Do the actions"', to: "end" },
        ],
      },
      {
        start: "A decision changes, or its review date arrives",
        items: [
          { step: "change" },
          { ask: "Only a mistake?", down: "No", side: "Yes", sideBox: '"Correct a mistake"', to: "end" },
          { ask: "Has it changed?", down: "No", side: "Yes", sideBox: '"Replace with a new decision"', to: "end" },
          { box: '"Reviewed, it stays"' },
        ],
      },
    ],
  };
}
