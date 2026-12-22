import "server-only";
import { AUTH } from "@/lib/auth/codes";
import { readNotes, readPendingReads, readPendingReadsOf, readPolicies } from "@/lib/policies/read";
import { labelOf, reviewState, standingOf } from "@/lib/policies/types";
import type { TodoProvider } from "@/lib/todo/provider";
import type { TodoItem } from "@/lib/todo/types";

// To do of Policies (docs/base-policies.md):
//   - Who is asked to read a version: one row each (red once it is in force).
//   - Who manages: one row "N policies to review" (red when one is overdue).

export const policyReadsTodo: TodoProvider = {
  key: "policy-reads",
  entryKey: "policies",
  // For her coordinator (Follow-up): the same rule of the database for another person (policy_pending_reads_of).
  forPerson: {
    how: "own",
    async load({ user, today }, person) {
      if (!user.service) return [];
      const team = user.authorizations.has(AUTH.GOVERNANCE_POLICIES_SUGGEST);
      return (await readPendingReadsOf(person.id, team)).map(
        (p): TodoItem => ({
          id: `policy-reads-person:${p.versionId}`,
          urgency: p.effectiveDate <= today ? "red" : "orange",
          title: "Read the new version of a policy",
          detail: labelOf(p),
          action: "Open",
          href: `/governance/policies/${p.policyId}`,
          due: p.effectiveDate,
        }),
      );
    },
  },
  async load({ user, today }) {
    if (!user.service) return [];
    return (await readPendingReads()).map(
      (p): TodoItem => ({
        id: `policy-reads:${p.versionId}`,
        urgency: p.effectiveDate <= today ? "red" : "orange",
        title: "Read the new version of a policy",
        detail: labelOf(p),
        action: "Read",
        href: `/governance/policies/${p.policyId}`,
        due: p.effectiveDate,
      }),
    );
  },
};

export const policyReviewTodo: TodoProvider = {
  key: "policy-review",
  entryKey: "policies",
  needs: AUTH.GOVERNANCE_POLICIES_MANAGE,
  async load({ user, today }) {
    if (!user.service) return [];
    const [policies, openings, notes] = await Promise.all([
      readPolicies(user.service.id, "policy"),
      readPolicies(user.service.id, "opening"),
      readNotes({ serviceId: user.service.id }),
    ]);
    const due = [...policies, ...openings].filter((p) => {
      const state = reviewState(p.nextReview, today);
      return !p.archived && standingOf(p.versions, today).latest && (state === "overdue" || state === "soon");
    });
    if (!due.length) return [];
    const overdue = due.filter((p) => reviewState(p.nextReview, today) === "overdue").length;
    const noted = new Set(notes.map((n) => n.policyId));
    const withNotes = due.filter((p) => noted.has(p.id)).length;
    return [
      {
        id: "policy-review:all",
        urgency: overdue ? "red" : "orange",
        title: `${due.length} ${due.length === 1 ? "policy" : "policies"} to review`,
        detail: [overdue ? `${overdue} overdue` : "Due soon", ...(withNotes ? [`${withNotes} with notes`] : [])].join(" · "),
        action: "Review",
        href: "/governance/policies/review",
        count: due.length,
      },
    ];
  },
};
