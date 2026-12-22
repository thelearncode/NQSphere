import "server-only";
import { AUTH } from "@/lib/auth/codes";
import type { MenuSource } from "@/lib/menu/sources";
import { readPolicies } from "@/lib/policies/read";
import { labelOf, reviewState, standingOf } from "@/lib/policies/types";
import type { Check, Fact } from "@/lib/readiness/types";

// What Governance counts for Readiness (docs/base-readiness.md): every policy has been reviewed before its day. The same
// rule as the To do of who manages policies (lib/todo/providers/policies.ts), so only they run it.

export const policyReviewReadiness: MenuSource<Check> = {
  key: "readiness-policy-review",
  entryKey: "policies",
  needs: AUTH.GOVERNANCE_POLICIES_MANAGE,
  async load({ user, today }) {
    if (!user.service) return [];
    const [policies, openings] = await Promise.all([readPolicies(user.service.id, "policy"), readPolicies(user.service.id, "opening")]);
    // Only what is published: a draft has no review to be late for.
    const facts: Fact[] = [...policies, ...openings]
      .filter((p) => !p.archived && standingOf(p.versions, today).latest)
      .map((p) => {
        const state = reviewState(p.nextReview, today);
        const base = {
          id: `policy-review:${p.id}`,
          subjectId: p.id,
          subject: labelOf(p),
          owner: p.kind === "opening" ? "Opening page" : "Policy",
          until: p.nextReview,
          href: `/governance/policies/${p.id}`,
        };
        if (state === "overdue") return { ...base, standing: "gap" as const, state: "Review overdue", with: "Who manages policies" };
        if (state === "soon") return { ...base, standing: "soon" as const, state: "Review due soon", with: "Nobody yet" };
        if (state === "ok") return { ...base, standing: "valid" as const, state: "Reviewed, next review set", with: "Nobody" };
        return { ...base, standing: "gap" as const, state: "No review date", with: "Who manages policies" };
      });
    if (facts.length === 0) return [];
    return [
      {
        key: "policy-review",
        area: "service" as const,
        title: "Policies reviewed on time",
        level: "required" as const,
        critical: false,
        counts: "published policies and opening pages",
        subjectKind: "policy" as const,
        entryKey: "policies",
        facts,
      },
    ];
  },
};
