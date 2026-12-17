import type { Guide } from "@/lib/procedures/types";

// How Medication works, in plain words, for Governance > Procedures (docs/base-procedimientos.md; Irene, 16/12/2026:
// "el menú de medicación ya está, habría que crear el procedimiento... puede iniciarlo el padre (si tiene autorización) o
// la educadora. Si no está firmado no se puede dar dosis. Si no se ha registrado la recepción de la medicina no se puede
// dar dosis"). WHOEVER CHANGES MEDICATION CHANGES THIS TEXT IN THE SAME THREAD: a service that already published its
// procedure is told there is a change and decides.

const WHERE = "Care > Medication";
const WRITES = "The educator of the child (or her assistant or relief)";

export function medicationGuide(): Guide {
  return {
    key: "medication",
    title: "Medication",
    area: "Care",
    intro:
      "How medicine is given to a child: the form, the parent's signature, receiving the medicine and recording each dose. " +
      "A dose is never given without a signature and without the medicine received.",
    roles: ["SERVICE_ADMIN", "COORDINATOR", "EDUCATOR", "ASSISTANT"],
    steps: [
      {
        key: "form",
        title: "Write the medication form",
        why:
          "One form for each child, medicine and period says exactly what may be given, when and how. It is what the parent authorises and what the educator follows, " +
          "so nobody depends on memory or on what was said at the door.",
        who: "The educator of the child, or a parent who can authorise medication",
        where: `${WHERE}, "New medication form"`,
        does: [
          "Choose the child. Write the medicine, its expiry date, the dosage and the times.",
          'If it is given on set days: write the days of the week, the first and last day, "Times a day" and each time as hours and minutes (for example 08:00 and 15:00).',
          "If it is only if needed (an EpiPen, a puffer): there is no last day and no daily maximum. It is valid while the box is in date.",
          'If a parent who can authorise medication writes it: they sign under the form and press "Save and sign".',
          'If the educator writes it: press "Save". The form waits for the signature.',
        ],
        then: "The form is saved. Until the parent signs it, no dose can be given.",
      },
      {
        key: "sign",
        title: "Get the parent's signature",
        why:
          "Medicine is only given with the written authorisation of a parent, or of a person the family authorised. The signature says the medicine, the dose and the days, so what was authorised is on record.",
        who: "A parent or person who can authorise medication. The educator asks.",
        where: `${WHERE}, the form`,
        does: [
          'If the parent is there: "The parent signs here now", on your device. They get an email copy.',
          'If not: "Send to sign". They get an email and a line in their To do. Use "Remind" if they have not signed.',
          'If you change a form that is already signed (before any dose): it asks for the signature again.',
        ],
        then: "Signed. The form is Signed. Until then it says Waiting for signatures and stays in the educator's To do.",
      },
      {
        key: "receive",
        title: "Receive the medicine",
        why:
          "The medicine must be in its original box, with the child's name and before its expiry date. Checking it when it arrives, and writing who brought it, is what makes it safe to give. " +
          "The expiry date of the box is the one that counts.",
        who: WRITES,
        where: `${WHERE}, the form, "Receive"`,
        does: [
          "Write who brought it and the expiry date on the box, and answer the questions: the name of the child is on the box or the label (written by the parent is fine), original packaging, the label matches the form, stored as asked, quantity.",
          'If the child\'s name is not on it: answer "No". It is not received: give the box back and tell the parent.',
          "If you want to keep proof: add a photo of the medicine.",
          'If a new box arrives later (the first one is finished or has expired): "Receive a new box".',
        ],
        then: "The medicine is received. The expiry date goes into the Calendar and, when the box is about to expire, into the To do of the educator.",
      },
      {
        key: "dose",
        title: "Give the dose and record it",
        why:
          "Each dose has its own record: when, how much, how, and who gave it with their signature. It protects the child, the educator and the service, and it tells the parents what was given.",
        who: WRITES,
        where: `${WHERE}, the form, "Record a dose"`,
        does: [
          'In an emergency, if the service accepts it, and the form is not signed: "Verbal authorisation". Write who gave permission by phone (a parent or a doctor), when and what was agreed. The parents get an email with it and still have to sign. The medicine has to be received too.',
          'The button "Record a dose" works only when the form is signed and the medicine is received, and the box is not expired. Otherwise it is greyed out and says why.',
          'Before giving it, check the child, the label, the dose, the time and how: tick "I checked before giving it".',
          "Write the time, the dose given and how it was given, and sign.",
          'If the child refused it or it was not given: choose "Refused" or "Not given" and write why.',
          'If the child had a dose at home: note it in "Last dose at home".',
          "If the dose is late on a set day: it turns red in the To do of the educator.",
        ],
        then: "The parents get an email. A day with a missing dose shows up in the To do of the educator and the coordinator.",
      },
      {
        key: "end",
        title: "Change it or finish it",
        why:
          "What was signed can't be rewritten: a form with doses is closed and a copy with the change opens, so the record always shows what applied on each day. Nothing is deleted: the service keeps the record.",
        who: "The educator, or a parent who can authorise medication",
        where: `${WHERE}, the form`,
        does: [
          'If nothing was given yet: "Change", write the change and the parent signs again.',
          'If a dose was already given: "Change" closes the form today and opens a copy with the change, to be signed before the next dose.',
          'If the medicine is no longer given: "Stop". The form and its doses stay, archived.',
          "If the period ends: the form is archived by itself.",
          'For the regulator or a parent: "Print / Download PDF".',
        ],
        then: "The form goes to Archived. It is never deleted.",
      },
    ],
    // Four starts. Preparing: the educator writes the form and receives the medicine, or a parent writes it. Giving: one tree
    // for every dose, planned or in an emergency. Ending: the treatment changes or ends (Irene, 16/12/2026: "recibir la
    // medicina junto a la creación del formulario; y en un árbol aparte la administración, planificada o de emergencia").
    flow: [
      {
        start: "The educator writes the form and receives the medicine",
        items: [
          { step: "form" },
          { step: "sign" },
          {
            ask: "Has the parent signed?",
            down: "Yes",
            side: "No: remind them",
            to: "back",
            back: "sign",
          },
          { step: "receive" },
          {
            ask: "Is the name of the child on the box?",
            down: "Yes",
            side: "No",
            sideBox: "It is not received: give the box back and tell the parent",
            to: "end",
          },
          { box: "The medicine is received. Doses can be given: see \"A dose has to be given\"" },
        ],
      },
      {
        start: "A parent who can authorise medication writes the form",
        items: [
          { box: 'The parent writes the form and signs under it: "Save and sign"' },
          { box: 'The educator goes on with "Receive the medicine"' },
        ],
      },
      {
        start: "A dose has to be given, planned or in an emergency",
        items: [
          {
            ask: "Is the form signed?",
            down: "Yes",
            side: "No",
            sideBox:
              'No dose. Ask the parent to sign. In an emergency, if the service allows it: "Verbal authorisation" (the parent signs later)',
            to: "end",
          },
          {
            ask: "Is the medicine received and in date?",
            down: "Yes",
            side: "No",
            sideBox: "No dose. Receive the medicine, or a new box",
            to: "end",
          },
          { step: "dose" },
          {
            ask: "Was the dose given?",
            down: "Yes",
            side: "No",
            sideBox: 'Record "Refused" or "Not given" and why',
            to: "rejoin",
          },
          { box: "The parents get an email" },
          { ask: "Another dose to give?", down: "No", side: "Yes: the next one", to: "back", back: "dose" },
        ],
      },
      {
        start: "The treatment changes or ends",
        items: [
          { step: "end" },
          {
            ask: "Was any dose already given?",
            down: "No",
            side: "Yes",
            sideBox: "The form closes today and a copy with the change opens, to be signed",
            to: "end",
          },
          { box: "Change the form: the parent signs it again" },
        ],
      },
    ],
  };
}
