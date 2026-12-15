import { stepsOn, type Flow, type StepKey } from "@/lib/growth/flow";
import type { FlowItem, FlowLane, Guide, Words } from "@/lib/procedures/types";

// How the Growth Plan works, in plain words, for Governance > Procedures (docs/base-procedimientos.md; Irene,
// 09/12/2026). WHOEVER CHANGES GROWTH CHANGES THIS TEXT IN THE SAME THREAD: a service that already published its
// procedure is told there is a change and decides. The names, the order, what is on and how often a check-in is due
// come from the flow of the service.

const MINE = "People > Growth Plan";
const TEAM = "People > Growth Plans";

// The why of each step (Irene, 13/12/2026: "no puede ser que un procedimiento tenga el gráfico y otro no. y el why").
const WHY: Record<StepKey, string> = {
  self_assessment:
    "Starting from how the educator sees their own practice makes the goals theirs, and shows where support is needed.",
  goals:
    "Goals with actions and dates turn \"improve\" into something that can be done and shown. The National Quality Standard asks for the performance of each educator to be regularly evaluated, with an individual plan for their learning and development (element 7.2.3).",
  agreement:
    "Both sign so it is clear what was agreed and when: the educator commits to the goals and the coordinator to support them. It is the evidence that there is a plan.",
  check_ins:
    "A plan read only at the start and at the end does not change practice. Regular talks find what is stuck while there is still time, and their notes show the follow-up.",
  family_feedback:
    "Families see things the service does not. Their view helps the educator, and working in partnership with families is part of the National Quality Standard (Quality Area 6).",
  closing:
    "Closing the plan records what was achieved and what was not, so the next one starts from there and not from zero.",
};

function words(key: StepKey, months: number): Omit<Words, "title" | "why"> {
  switch (key) {
    case "self_assessment":
      return {
        who: "Educator",
        where: MINE,
        does: [
          "Answer the questions and rate the quality areas.",
          'Under an answer, press "Add to my plan" (or "Add as a goal" for an area) to work on it.',
        ],
        then: "Your coordinator can read it.",
      };
    case "goals":
      return {
        who: "Educator, Coordinator",
        where: `${MINE} and ${TEAM}`,
        does: [
          'Educator: "New goal", then add its actions and their due dates. An action can be a course.',
          "Coordinator: write notes and suggest actions. The educator accepts or declines them.",
          "Attach evidence to the actions and mark them as done.",
          "If the coordinator suggests an action: the educator accepts it or declines it.",
          "Goals and actions can be added at any time of the plan, not only at the start.",
        ],
        then: "With at least one goal, the plan can be signed.",
      };
    case "agreement":
      return {
        who: "Educator, Coordinator",
        where: `${MINE} and ${TEAM}`,
        does: [
          'Educator: draw your signature and press "Sign and send".',
          'Coordinator: "Sign and accept", "Request changes" or "Reject".',
          "If the coordinator asks for changes or rejects it: the educator changes the goals and sends it again.",
        ],
        then: "If the goals change later, the plan is sent and signed again.",
      };
    case "check_ins":
      return {
        who: "Coordinator, Educator",
        where: TEAM,
        does: [
          'Coordinator: "Plan a check-in". The educator accepts or declines it in Calendar. "Change date" moves it.',
          'After the meeting: "Mark as held", write what you talked about and update the actions.',
          'If the day does not suit: "Change date".',
          'If the talk was not planned: "Log one that already happened".',
          "If the goals changed: the educator sends the plan again and both sign it.",
        ],
        then: `Check-ins are repeated during the whole plan, from the moment it is agreed: one is due every ${months === 1 ? "month" : `${months} months`}, and you can hold more.`,
      };
    case "family_feedback":
      return {
        who: "Coordinator",
        where: TEAM,
        does: [
          '"Ask the parents": choose who receives the email, the questions and the day to answer by.',
          "Read each answer and tick the ones the educator can see.",
          "If a parent did not allow their name to be shown: the educator can't see it.",
        ],
        then: 'The educator only sees the answers that are ticked. After "Close the round" you can ask the parents again.',
      };
    case "closing":
      return {
        who: "Coordinator, Educator",
        where: TEAM,
        does: [
          'Coordinator: "Open the closing review".',
          "Each one writes their part and you choose the unfinished goals that go into the next plan.",
          'The educator signs first; then the coordinator presses "Sign and close the plan".',
          "If a goal is not finished: choose whether it goes into the next plan.",
        ],
        then: 'The plan is closed and the cycle starts again: "Start the next plan".',
      };
  }
}

/**
 * How the steps follow each other, for the diagram (Irene, 13/12/2026: "añádeme el diagrama a growth plan"): the plan,
 * with the agreement that can go back to the goals and the check-ins that repeat until it is closed; the families are
 * asked apart, whenever the coordinator wants. Only the steps the service has on, in its order.
 */
function flowOf(on: StepKey[]): FlowLane[] {
  const step = (key: StepKey): FlowItem => ({ step: key });
  const plan: FlowItem[] = [
    ...on.filter((k) => k === "self_assessment" || k === "goals").map(step),
    step("agreement"),
    { ask: "Does the coordinator accept it?", down: "Yes", side: "No: send it again", to: "back", back: "goals" },
    step("check_ins"),
    { ask: "Have the goals changed?", down: "No", side: "Yes", sideBox: "The educator sends the plan again and both sign it", to: "rejoin" },
    { box: "Go on with the actions of the plan" },
    { ask: "Time to close the plan?", down: "Yes", side: "No: next check-in", to: "back", back: "check_ins" },
    step("closing"),
    { box: "Start the next plan: the unfinished goals chosen go with it" },
  ];
  const families: FlowLane[] = on.includes("family_feedback")
    ? [{ start: "The coordinator wants the families' view, at any time", items: [step("family_feedback")] }]
    : [];
  return [{ start: "A new plan starts", items: plan }, ...families];
}

export function growthGuide(flow: Flow): Guide {
  return {
    key: "growth",
    title: "Growth Plan",
    area: "People",
    intro: "How an educator and their coordinator agree on goals, follow them during the year and close the plan.",
    roles: ["SERVICE_ADMIN", "COORDINATOR", "EDUCATOR"],
    steps: stepsOn(flow).map((s) => ({ key: s.key, title: s.name, why: WHY[s.key], ...words(s.key, flow.checkInMonths) })),
    flow: flowOf(stepsOn(flow).map((s) => s.key)),
  };
}
