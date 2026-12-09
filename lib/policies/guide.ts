import type { Guide } from "@/lib/procedures/types";
import { NOTICE_DAYS, REVIEW_SOON_DAYS } from "@/lib/policies/types";

// How the policies are changed and reviewed, in plain words, for Governance > Procedures (docs/base-procedimientos.md).
// About the changes, not about reading a policy (Irene, 10/12/2026: "una cosa es leer una policy, otra es hacer un
// review... llámale Policies review y céntrate en los cambios").
// WHOEVER CHANGES POLICIES CHANGES THIS TEXT IN THE SAME THREAD: a service that already published its procedure is told
// there is a change and decides. The numbers come from the code.

const WHERE = "Governance > Policies";
const PUBLISH = [
  'Press "Publish...": write the Amendments (what changed) and choose the day it is in force from and the next review.',
  'Decide whether the team must read it ("Ask the team to confirm they have read it") and whether the families get an email ("Tell the families").',
];

export function policiesGuide(): Guide {
  return {
    key: "policies",
    title: "Policies review",
    area: "Governance",
    intro: "How the policies of the service are changed: a change that can wait, an urgent change, and the review cycle.",
    roles: ["SERVICE_ADMIN", "COORDINATOR"],
    steps: [
      {
        key: "note",
        title: "A change that can wait: leave a note",
        who: "The team",
        where: "On the page of the policy",
        does: [
          'Write what should change and why, and press "Send" ("Add note" for who manages the policies).',
          "In the list of policies, the column Notes shows how many notes each policy has.",
        ],
        then: "The note waits for the next review of the policy.",
      },
      {
        key: "urgent",
        title: "An urgent change",
        who: "Who manages the policies",
        where: "On the page of the policy",
        does: [
          'Press "Edit" and change the text. "Save draft" keeps it without showing it to the team.',
          'If the change answers a note, tick it in "Notes to include".',
          ...PUBLISH,
        ],
        then: `The old version is kept in History. If the change matters to the families, give them at least ${NOTICE_DAYS} days notice.`,
      },
      {
        key: "review",
        title: "The review cycle",
        who: "Who manages the policies",
        where: `${WHERE}, tab "To review"`,
        does: [
          `The tab lists the policies with notes and the ones whose review is due in the next ${REVIEW_SOON_DAYS} days or is overdue. They are also in your To do.`,
          "Open them one by one.",
          'Nothing to change: press "Reviewed, no changes" and choose the next review.',
          'Something to change: press "Edit", change it and tick in "Notes to include" the notes this version answers. Then publish it as an urgent change.',
          'A note that will not be done: press "Dismiss".',
        ],
        then: "The policy leaves the tab until its next review.",
      },
    ],
  };
}
