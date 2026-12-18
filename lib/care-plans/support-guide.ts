import type { Guide } from "@/lib/procedures/types";

// How the Support Plan works, in plain words, for Governance > Procedures (docs/base-procedimientos.md and
// docs/base-individual-support.md, NQSphere; Irene, 18/12/2026: every menu of Care has its procedure, with why and
// diagram). WHOEVER CHANGES THE SUPPORT PLANS CHANGES THIS TEXT IN THE SAME THREAD: a service that already published its
// procedure is told there is a change and decides.

const WHERE = "Care > Support Plans";
const STAFF = "The coordinator or the educator of the child";

export function supportPlansGuide(): Guide {
  return {
    key: "support-plans",
    title: "Support Plan",
    area: "Care",
    intro:
      "How the plan of a child who needs individual support (ADHD, autism, a speech delay, any additional need) is written, signed and kept up to date. " +
      "It says what helps the child and how the family and the educators work together.",
    roles: ["SERVICE_ADMIN", "COORDINATOR", "EDUCATOR", "ASSISTANT"],
    steps: [
      {
        key: "start",
        title: "Start the plan",
        why:
          "A child who needs support should not wait for it. Starting the plan as soon as the need is known means every educator works in the same way from the first day. " +
          "A template for the need brings the strategies that usually help, so the plan is not written from zero.",
        who: STAFF,
        where: `${WHERE}, "New plan"`,
        does: [
          'Tick "Individual support plan" in the file of the child if it is not ticked: until there is a plan, it shows in the To do of the coordinator as "needs a support plan and has none".',
          'Press "New plan", choose the child, write the name of the support need and choose a template (ADHD, Autism, Additional needs, Speech and language...), or start blank.',
          'Check the parents in General information and mark who "Gets the plan".',
          'Check the date in "Renew this plan on": it comes 12 months ahead and can be changed.',
        ],
        then: "The plan is a draft with its parts to fill in.",
      },
      {
        key: "prepare",
        title: "Fill in the parts",
        why:
          "The parent knows what the child is like at home and what the doctor or therapist said. The educator knows what happens in the service day. " +
          "The professional's report is the reason for the strategies: without it, or without a reason why there is none, the plan rests on guesses.",
        who: `${STAFF}, and the parent for their part`,
        where: `${WHERE}, the plan`,
        does: [
          'Use "Give to the parent" on "About the support need": they get an email and write the strengths, the hard situations and what helps. "Remind" sends it again.',
          "Write the professionals who support the child (the paediatrician, the therapist) and their phones.",
          "Upload the report from a professional and write the day a new one is due.",
          'If there is no report: write why in "If there is no report, why". One of the two is needed to send the plan.',
          "Change the communication plan and the strategies to fit this child.",
          'If the child takes medication for this: answer "Yes". The medicine is given only with a Medication form, in Care > Medication.',
          'Check what the parent wrote and press "Mark as done" on every part.',
        ],
        then: "Every part is done and the plan can be sent for signatures.",
      },
      {
        key: "sign",
        title: "Send it and sign it",
        why:
          "The signatures show that the family agrees with what will be done, that the service has read it, and that the family knows what information is shared and with whom: only with their written consent.",
        who: "The parent, then the educator, then the service",
        where: `${WHERE}, the plan`,
        does: [
          '"Send for signatures": the parent gets an email.',
          'Each one reads the whole plan and presses "Read and sign", in order.',
          'If something is wrong before everybody signed: "Take back to draft" and write why.',
        ],
        then: "The plan is Signed and that version is kept as it was signed.",
      },
      {
        key: "use",
        title: "Use it every day",
        why:
          "A plan that stays in a file does not help the child. The quick guide puts what matters in front of whoever is caring for the child that day, whether it is the educator, her assistant or a relief educator.",
        who: "Every educator of the child, her assistant and the relief educator",
        where: `${WHERE}, or the button "Support Plans" in the file of the child`,
        does: [
          'Read the quick guide (the blue one) of the child before caring for them: the hard situations, the signs, what helps and the calming tools.',
          "Follow the strategies and keep the family informed as the communication plan says.",
          "If a strategy does not work: suggest a change and the coordinator decides.",
          "The assistant and the relief educator read the plan but do not change it.",
        ],
        then: "The child is cared for in the same way by everybody.",
      },
      {
        key: "review",
        title: "Keep it up to date",
        why:
          "Children change. A plan nobody has checked can ask the educator to do something that no longer helps. The renewal date and the date of the new report keep the review from depending on somebody remembering it.",
        who: STAFF,
        where: `${WHERE}, the plan`,
        does: [
          "30 days before the renewal date the plan appears in To do and in the Calendar.",
          'If the plan changed, the need changed or the report is new: open the plan again ("Reopen the plan"), change what is needed and get it signed again. The old version is kept.',
          "If the child no longer needs support: take the tick \"Individual support plan\" off their file. Their open support plans are archived with the reason written.",
          "Ask the family for the new report before the old one expires.",
        ],
        then: "The new version is signed by everybody and the old one is kept.",
      },
    ],
    flow: [
      {
        start: "A child needs individual support",
        items: [
          { step: "start" },
          { step: "prepare" },
          {
            ask: "Is there a report from a professional?",
            down: "Yes",
            side: "No",
            sideBox: 'Write why there is none, in "If there is no report, why"',
            to: "rejoin",
          },
          { box: "Upload the report and the day a new one is due" },
          { step: "sign" },
          { step: "use" },
        ],
      },
      {
        start: "Every 12 months, or when something changes",
        items: [
          { step: "review" },
          {
            ask: "Does the child still need the plan?",
            down: "Yes",
            side: "No",
            sideBox: "Take the tick off the file of the child: the open plans are archived, with the reason",
            to: "end",
          },
          { ask: "Did the plan change?", down: "Yes", side: "No", sideBox: "Set the next renewal date", to: "end" },
          { box: "Open a new version: signed again by everybody" },
        ],
      },
    ],
  };
}
