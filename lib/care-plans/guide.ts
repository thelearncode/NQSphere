import type { Guide } from "@/lib/procedures/types";

// How the Medical Condition Plan works, in plain words, for Governance > Procedures (docs/base-procedimientos.md and
// docs/base-medical-condition.md, NQSphere; Irene, 16/12/2026). WHOEVER CHANGES THE PLAN CHANGES THIS TEXT IN THE SAME
// THREAD: a service that already published its procedure is told there is a change and decides.

const WHERE = "Care > Medical Conditions";
const STAFF = "The coordinator or the educator of the child";

export function medicalConditionsGuide(): Guide {
  return {
    key: "medical-conditions",
    title: "Medical Condition Plan",
    area: "Care",
    intro:
      "How the plan of a child with a medical condition is written, signed and kept up to date. " +
      "One plan for each condition, and nobody cares for the child without knowing what to do in an emergency.",
    roles: ["SERVICE_ADMIN", "COORDINATOR", "EDUCATOR", "ASSISTANT"],
    steps: [
      {
        key: "start",
        title: "Start the plan",
        why:
          "Starting it as soon as the service knows about the condition means the child is not in care without written instructions. " +
          "A template for the condition brings the risks that are easy to forget.",
        who: STAFF,
        where: `${WHERE}, "New plan"`,
        does: [
          'Tick "Medical condition" in the file of the child if it is not ticked: the plan then shows as pending.',
          'Press "New plan", choose the child, write the name of the condition and choose a template, or start blank.',
          'Check the parents in General information and mark who "Gets the plan".',
        ],
        then: "The plan is a draft with its parts to fill in.",
      },
      {
        key: "prepare",
        title: "Fill in the parts",
        why:
          "The parent knows how the condition shows in their child; the service knows its own rooms, outings and routines. The plan needs both.",
        who: `${STAFF}, and the parent for their part`,
        where: `${WHERE}, the plan`,
        does: [
          'Use "Give to the parent" on "About the condition": they get an email and fill it in. "Remind" sends it again.',
          "Upload the doctor's action plan and write the day it has to be renewed.",
          "Change the communication plan and the risks to fit this child. Set the level of each risk.",
          'Check what the parent wrote and press "Mark as done" on every part.',
        ],
        then: "Every part is done and the plan can be sent for signatures.",
      },
      {
        key: "sign",
        title: "Send it and sign it",
        why:
          "The signatures show that the family agrees with what will be done and that the people who care for the child have read it.",
        who: "The parent, then the educator, then the coordinator",
        where: `${WHERE}, the plan`,
        does: [
          '"Send for signatures": the parent gets an email.',
          'Each one reads the whole plan and presses "Read and sign", in order.',
          "If something is wrong before everybody signed, take it back to draft and write why.",
        ],
        then: "The plan is Signed and that version is kept as it was signed.",
      },
      {
        key: "medication",
        title: "Add the medicine",
        why:
          "A medicine for the condition (an EpiPen, a puffer) can only be given with a signed Medication form and with the medicine in the service.",
        who: `${STAFF} asks; the parent signs; the educator receives the medicine`,
        where: `${WHERE}, the plan, "Request a Medication form"`,
        does: [
          'Answer "Yes" to "Takes medication for this condition?" and request the Medication form.',
          "The parent signs the form in Medication, before or after signing the plan.",
          "When the medicine arrives, record it in Medication.",
        ],
        then: 'The plan is closed. Until then what is missing stays in "Missing" and in To do.',
      },
      {
        key: "review",
        title: "Keep it up to date",
        why:
          "Conditions and doses change. A plan nobody has checked can tell an educator to do the wrong thing.",
        who: STAFF,
        where: `${WHERE}, the plan`,
        does: [
          "Read the quick guide of each child with a condition before caring for them.",
          "If a strategy does not work, the educator suggests a change and the coordinator decides.",
          'After an incident, a change in the condition or when it says "Renewal due": open a new version, change what is needed and get it signed again.',
          "Ask the family for the new doctor's action plan before the old one expires.",
        ],
        then: "The new version is signed by everybody and the old one is kept.",
      },
    ],
    flow: [
      {
        start: "A child has a medical condition",
        items: [
          { step: "start" },
          { step: "prepare" },
          { step: "sign" },
          { ask: "Does the child take medication for it?", down: "Yes", side: "No", sideBox: "Nothing else to add", to: "rejoin" },
          { step: "medication" },
          { box: "The plan is closed" },
        ],
      },
      { start: "Every 12 months, or when something changes", items: [{ step: "review" }, { ask: "Did the plan change?", down: "Yes", side: "No", to: "end" }, { box: "Signed again by everybody" }] },
    ],
  };
}
