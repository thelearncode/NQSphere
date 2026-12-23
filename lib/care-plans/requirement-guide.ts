import type { Guide } from "@/lib/procedures/types";

// How Parent Requirements work, in plain words, for Governance > Procedures (docs/base-procedimientos.md and
// docs/base-parent-requirements.md, NQSphere; Irene, 16/12/2026). WHOEVER CHANGES PARENT REQUIREMENTS CHANGES THIS TEXT
// IN THE SAME THREAD: a service that already published its procedure is told there is a change and decides.

const WHERE = "Care > Parent Requirements";
const STAFF = "The coordinator or the educator of the child";

export function parentRequirementsGuide(): Guide {
  return {
    key: "parent-requirements",
    title: "Parent Requirements",
    area: "Care",
    intro:
      "What a family asks for in the care of their child (food, sleep, toileting or anything else), and the acknowledgement " +
      "the parent and the educator both sign. Allergies and medical conditions that need action go in Medical Conditions.",
    roles: ["SERVICE_ADMIN", "COORDINATOR", "EDUCATOR"],
    steps: [
      {
        key: "write",
        title: "Write the requirement and sign it",
        why:
          "A request made at the door is forgotten or understood differently. Written down and signed, everybody who cares for " +
          "the child does the same thing.",
        who: `${STAFF}, or the parent`,
        where: `${WHERE}, "New requirement"`,
        does: [
          'If the family has asked for something, tick "Parent requirements" in the file of the child: it then shows as "Needed".',
          "Choose the child and the parent it goes to, and write the requirement in a few words.",
          "If it is an allergy or a medical condition that needs a plan, use Medical Conditions instead.",
          "Read the acknowledgement, sign in your row and send it.",
        ],
        then: "The next person to sign gets an email.",
      },
      {
        key: "sign",
        title: "Read it and sign it",
        why: "Both signatures show that the family and the educator agree on what will be done.",
        who: "The parent and the educator: whoever did not write it",
        where: `${WHERE}, the requirement`,
        does: [
          "Read the requirement and the acknowledgement.",
          "A parent can change what is written before signing: it goes back to the other person to sign again, with the change in yellow.",
          'Use "Remind" if the parent has not signed, and "Add a note" for a call or a talk about it.',
        ],
        then: "The requirement is Signed and that version is kept as it was signed.",
      },
      {
        key: "follow",
        title: "Follow it every day",
        why: "Signing is only the agreement: the child is looked after by whoever is there that day.",
        who: "The educator and the coordinator",
        where: 'The file of the child, "What you need to know"',
        does: [
          "Read what each family asks for before caring for their child.",
          'If it can not be followed or no longer makes sense, talk to the family and press "Make a new copy" (the signed one can’t be changed).',
        ],
        then: "The child is cared for as agreed.",
      },
      {
        key: "renew",
        title: "Copy, renew or archive it",
        why: "Children grow: what was right a year ago (a nap, a bottle, a food) may not be right now.",
        who: STAFF,
        where: `${WHERE}, the requirement`,
        does: [
          'A month before the renewal date it appears in To do: press "Renew (new copy)", change what is needed and sign.',
          'Something changes before that: press "Make a new copy". The signed one stays in force until the copy is signed.',
          "The copy is signed by both and the old one goes to the archive by itself.",
          'If it is no longer needed, "Archive" it and write why.',
        ],
        then: "Only what still applies stays active.",
      },
    ],
    flow: [
      {
        start: "A family asks for something",
        items: [{ step: "write" }, { step: "sign" }, { step: "follow" }],
      },
      {
        start: "Every 12 months, or when it changes (new copy)",
        items: [{ step: "renew" }, { ask: "Is it still needed?", down: "Yes", side: "No", sideBox: "Archive it", to: "end" }, { box: "Signed again by both" }],
      },
    ],
  };
}
