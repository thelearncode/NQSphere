import type { Guide } from "@/lib/procedures/types";

// How the Court Order Plan works, in plain words, for Governance > Procedures (docs/base-procedimientos.md and
// docs/base-court-order.md, NQSphere; Irene, 16/12/2026). WHOEVER CHANGES THE PLAN CHANGES THIS TEXT IN THE SAME
// THREAD: a service that already published its procedure is told there is a change and decides.

const WHERE = "Care > Court Order";
const COORDINATOR = "The coordinator";

export function courtOrderGuide(): Guide {
  return {
    key: "court-order",
    title: "Court Order Plan",
    area: "Care",
    intro:
      "What the service does when a child has a court order, an intervention order or a parenting arrangement: " +
      "who can collect them, what to do if the wrong person arrives, and who may know.",
    roles: ["SERVICE_ADMIN", "COORDINATOR", "EDUCATOR", "ASSISTANT"],
    steps: [
      {
        key: "people",
        title: "Write down who can and who must not collect",
        why:
          "The educator opens the door. They need the answer on the file of the child, not in an email, and a restricted person must not read about the child in the app.",
        who: COORDINATOR,
        where: "Master Data > Children and Parents, the child, People",
        does: [
          "Ask the family for a copy of the order.",
          'Tick "Can collect" for who may, and "Must not collect" for who may not.',
          "Answer whether that person can still see information about the child in the app.",
          'Tick "Court order or parenting plan" in the file of the child: the plan then shows as pending.',
        ],
        then: "The warning shows at once in the file of the child.",
      },
      {
        key: "start",
        title: "Start the plan and fill it in",
        why:
          "The order is written for lawyers. The plan turns it into what each person does at the door, on an outing and on the phone.",
        who: COORDINATOR,
        where: `${WHERE}, "New plan"`,
        does: [
          'Press "New plan", choose the child and the kind of order.',
          "Upload the copy of the order, write the date it ends or must be renewed (if it has one) under the file, and what it says.",
          'For a court order, write what to do "If that person arrives" and add their photo if the family gave it for this.',
          "Change the risks to fit this family and set the level of each one.",
          'When it is done, press "Send for signatures".',
        ],
        then: "The educator finds it in To do, to read and sign. The family does not receive the plan.",
      },
      {
        key: "sign",
        title: "Read it and sign it",
        why: "The signatures show that who cares for the child and who answers for the service have read what to do.",
        who: "The educator, then the coordinator",
        where: `${WHERE}, the plan`,
        does: [
          'Each one, in order, reads the whole plan and signs at the end of it: "Sign and save".',
          'Use "Remind" if a signature is late.',
          "The plan is confidential: do not show it, forward it or talk about it with the family.",
        ],
        then: "The plan is Signed and that version is kept as it was signed.",
      },
      {
        key: "door",
        title: "At the door, every day",
        why: "A relief or an assistant may be the one who opens: what they need is in the file of the child, without the whole order.",
        who: "Whoever cares for the child",
        where: 'The file of the child, "What you need to know"',
        does: [
          'Read "At pick-up" before the first day with the child.',
          "Ask for photo identification if you do not know the person.",
          "If the person who must not collect arrives, do what the plan says and call 000 when there is danger.",
          "Write an incident and tell the coordinator.",
        ],
        then: "The child is only released to who can collect them.",
      },
      {
        key: "review",
        title: "Keep it up to date",
        why: "Orders end and are replaced. An old plan can stop a parent who is allowed, or let in one who is not.",
        who: COORDINATOR,
        where: `${WHERE}, the plan`,
        does: [
          "Thirty days before the order ends, ask the family whether it was renewed.",
          'When something changes, press "Make a new copy", write why and get the copy signed.',
          'When the order no longer applies, change People first and then "Archive" the plan with the reason.',
        ],
        then: "The signed plan stays in force until the copy is signed; then it is archived.",
      },
    ],
    flow: [
      {
        start: "A family brings an order",
        items: [{ step: "people" }, { step: "start" }, { step: "sign" }, { step: "door" }],
      },
      {
        start: "Every 12 months, when the order ends or changes",
        items: [{ step: "review" }, { ask: "Does the order still apply?", down: "Yes", side: "No", sideBox: "Archive the plan", to: "end" }, { box: "Signed again by everybody" }],
      },
    ],
  };
}
