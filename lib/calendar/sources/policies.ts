import "server-only";
import { AUTH } from "@/lib/auth/codes";
import type { CalendarSource } from "@/lib/calendar/source";
import type { CalendarItem } from "@/lib/calendar/types";
import { readPolicies } from "@/lib/policies/read";
import { labelOf, standingOf } from "@/lib/policies/types";

// The day each policy has to be reviewed, on the calendar of who manages them (docs/base-policies.md).
export const policyReviewDates: CalendarSource = {
  key: "policy-review",
  entryKey: "policies",
  needs: AUTH.GOVERNANCE_POLICIES_MANAGE,
  async load({ user, today }) {
    if (!user.service) return [];
    const [policies, openings] = await Promise.all([readPolicies(user.service.id, "policy"), readPolicies(user.service.id, "opening")]);
    return [...policies, ...openings].flatMap((p): CalendarItem[] => {
      if (p.archived || !p.nextReview || !standingOf(p.versions, today).latest) return [];
      return [
        {
          id: `policy-review:${p.id}`,
          kind: "due",
          date: p.nextReview,
          title: `Review: ${labelOf(p)}`,
          action: "Review",
          href: `/governance/policies/${p.id}`,
        },
      ];
    });
  },
};
