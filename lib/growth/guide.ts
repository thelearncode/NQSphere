import { stepsOn, type Flow, type StepKey } from "@/lib/growth/flow";
import type { Guide, Words } from "@/lib/procedures/types";

// How the Growth Plan works, in plain words, for Governance > Procedures (docs/base-procedimientos.md; Irene,
// 09/12/2026). WHOEVER CHANGES GROWTH CHANGES THIS TEXT IN THE SAME THREAD: a service that already published its
// procedure is told there is a change and decides. The names, the order, what is on and how often a check-in is due
// come from the flow of the service.

const MINE = "People > Growth Plan";
const TEAM = "People > Growth Plans";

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
          'A talk that was not planned: "Log one that already happened".',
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
        ],
        then: 'The plan is closed and the cycle starts again: "Start the next plan".',
      };
  }
}

export function growthGuide(flow: Flow): Guide {
  return {
    key: "growth",
    title: "Growth Plan",
    area: "People",
    intro: "How an educator and their coordinator agree on goals, follow them during the year and close the plan.",
    roles: ["SERVICE_ADMIN", "COORDINATOR", "EDUCATOR"],
    steps: stepsOn(flow).map((s) => ({ key: s.key, title: s.name, ...words(s.key, flow.checkInMonths) })),
  };
}
