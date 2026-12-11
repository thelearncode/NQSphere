import type { Guide } from "@/lib/procedures/types";
import { NOTICE_DAYS, REVIEW_SOON_DAYS } from "@/lib/policies/types";

// How the policies are kept up to date, for Governance > Procedures (docs/base-procedimientos.md). The whole procedure,
// with the why of each step, not only what the app does (Irene, 10/12/2026: "una cosa es leer una policy, otra es hacer
// un review... céntrate en los cambios... no solo lo que tú haces, sino el porqué... es el procedimiento global").
// WHOEVER CHANGES POLICIES CHANGES THIS TEXT IN THE SAME THREAD: a service that already published its procedure is told
// there is a change and decides. The numbers come from the code.

const MANAGES = "Service Admin or Coordinator";
const POLICY = "Governance > Policies, the policy";

export function policiesGuide(): Guide {
  return {
    key: "policies",
    title: "Policies review",
    area: "Governance",
    intro:
      "How the policies of the service are kept up to date: a change that can wait, an urgent change, publishing it, and the review of each policy before its review date. " +
      "The policies say how the service works and are part of what the regulator assesses: what the team does and what the policies say must be the same.",
    roles: ["SERVICE_ADMIN", "COORDINATOR"],
    steps: [
      {
        key: "need",
        title: "Decide if the change can wait",
        why:
          "Most changes can wait for the review of the policy: it is better to change a policy once, with everything gathered, than many times. " +
          "But a change in the law, a risk to a child or a policy that says something we no longer do cannot wait.",
        who: `Anyone in the team sees it; the ${MANAGES} decides`,
        where: POLICY,
        does: [
          'If it can wait: leave a note on the policy. The team writes it in "Suggest a change" and presses "Send"; the Service Admin or Coordinator writes it in "Notes for the next review" and presses "Add note". Say what should change and why.',
          "If it cannot wait: change it now (step 2), and say in the Amendments why it was urgent.",
          "If somebody in the team thinks it is urgent: they leave the note and also tell the Service Admin or Coordinator.",
        ],
        then:
          'The note waits for the next review. In the list of policies, the column "Notes" shows how many each policy has, and a policy with notes appears in the tab "To review". Who wrote the note sees "Waiting for review".',
      },
      {
        key: "draft",
        title: "Write the change",
        why: "The team keeps reading the version in force while the new one is written, so it can be prepared calmly and checked before anyone reads it.",
        who: MANAGES,
        where: `${POLICY}, "Edit"`,
        does: [
          'Press "Edit" ("Continue the draft" if one was started) and change the text. "Save draft" keeps it: only the Service Admin and Coordinator see it.',
          'If you want help: "AI review" proposes changes with the reason and the law behind each one. It is paid from your AI credit and only changes the draft: it never publishes.',
          'In "Notes to include", tick the notes this version answers. Leave the others: they stay for the next review.',
          "Fill in every [square bracket] left in the text: the publish window warns if there are any.",
          'If the change is no longer needed: "Discard the draft". The published version stays as it was.',
        ],
        then: "When it is ready, publish it (step 3).",
      },
      {
        key: "publish",
        title: "Publish it",
        why:
          "Publishing is when the service commits to the new text. The Amendments keep the record of what changed and why, for the team, the families and the regulator. " +
          `Families must be told before a change that affects them; the app uses ${NOTICE_DAYS} days as the minimum notice.`,
        who: MANAGES,
        where: `In the draft, "Publish..."`,
        does: [
          'Amendments: write what changed, so somebody who did not write it understands it. It is required from version 2. It is shown at the end of the policy, in "History" and in the email to the families.',
          "In force from: the day it applies. Until that day the team keeps the old version and sees that a new one is coming.",
          "Next review: one year from today is proposed. Choose an earlier date if the policy depends on something that is changing.",
          'If the team must know the change (it changes what they do): tick "Ask the team to confirm they have read it". Each person gets "Read the new version of a policy" in their To do, red once it is in force.',
          `If the change matters to the families: tick "Tell the families". They get an email at that moment with the Amendments, the date and the link to the policy. With less than ${NOTICE_DAYS} days notice the app warns: choose a later date.`,
          "If it is only wording, a typo or something internal: leave both unticked.",
        ],
        then:
          'The new version is published and the old one stays in "History". The ticked notes are closed: who wrote them sees "In version N". The app says how many family emails were sent.',
      },
      {
        key: "read",
        title: "If the team must read it: check that they have",
        why: "A policy the team has not read does not change what the team does. The record of who read it and when is the proof that they were told.",
        who: MANAGES,
        where: `${POLICY}, "Read by N of M"`,
        does: [
          'Only when you ticked "Ask the team to confirm they have read it" in step 3; otherwise there is nothing to check. Open the list: it shows who has read it and when.',
          "If somebody has not read it near the day it is in force: remind them, or go through it in the next team meeting.",
        ],
        then: "It leaves each person's To do when they press \"I have read it\".",
      },
      {
        key: "review",
        title: "Review each policy that is due",
        why:
          "Every policy has a review date so that it is checked at least once a year against the law and against how the service really works, even when nobody asked for a change.",
        who: MANAGES,
        where: 'Governance > Policies, tab "To review"',
        does: [
          `The tab lists the policies with notes and the ones whose review is due in the next ${REVIEW_SOON_DAYS} days or is overdue. Your To do shows "N policies to review" (red when one is overdue), and the review dates are on your calendar.`,
          "This is a cycle of its own: it starts when policies are due, not when somebody asks for a change. Open them one by one and, for each, read the policy and its notes.",
          'If nothing has to change: "Reviewed, no changes". Choose the next review (after today) and, if you want, a comment. The version stays the same; "History" records the review.',
          "If something has to change: write it and publish it (steps 2 and 3), ticking the notes the new version answers, and check it was read (step 4) if the team must read it.",
          'If a note will not be done: "Dismiss". Who wrote it sees "Not taken".',
          'If the policy is no longer needed: "Archive". Only the Service Admin and Coordinator see it, and it can be restored.',
        ],
        then: 'The policy leaves "To review" until its next review date, or until somebody leaves a new note. Then the next one, until "To review" is empty.',
      },
    ],
    // Two starts: a change somebody asks for, and the review when policies are due, one by one (Irene, 10/12/2026).
    flow: [
      {
        start: "Somebody sees that a policy should change",
        items: [
          { step: "need" },
          { ask: "Can it wait?", down: "No", side: "Yes", sideBox: "Leave a note for the next review", to: "end" },
          { step: "draft" },
          { step: "publish" },
          { ask: "Must the team read it?", down: "Yes", side: "No", to: "end" },
          { step: "read" },
        ],
      },
      {
        start: "Policies are due for review",
        items: [
          { step: "review" },
          { ask: "Does it need a change?", down: "No", side: "Yes", sideBox: "Write it and publish it: steps 2 and 3 (and 4 if the team must read it)", to: "rejoin" },
          { box: '"Reviewed, no changes" and the next review date' },
          { ask: "More policies to review?", down: "No", side: "Yes: the next one", to: "back" },
        ],
      },
    ],
  };
}
