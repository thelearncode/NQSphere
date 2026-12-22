"use server";

import { AUTH } from "@/lib/auth/codes";
import { getCurrentUser, hasAuth, timeZoneOf } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import { readParts, readPolicy } from "@/lib/policies/read";
import { amendmentsOf, standingOf, type Part } from "@/lib/policies/types";
import { todayIn } from "@/lib/time-zones";

// The text of a policy for the window of a course (Irene, 08/12/2026: only the policy, without the menus). Always the
// version in force at the moment of opening it.

export type CoursePolicy =
  | { parts: Part[]; since: string; dates: { effective: string; review: string | null; amendments: string } | null }
  | { error: string };

const NOT_THERE = { error: "This policy is not available." };

export async function readCoursePolicy(policyId: string): Promise<CoursePolicy> {
  const me = await getCurrentUser();
  if (!me?.service || !hasAuth(me, AUTH.GOVERNANCE_POLICIES) || !/^[0-9a-f-]{36}$/i.test(String(policyId))) return NOT_THERE;
  const policy = await readPolicy(policyId);
  if (!policy || policy.serviceId !== me.service.id || policy.archived) return NOT_THERE;
  const zone = timeZoneOf(me);
  const { inForce, latest } = standingOf(policy.versions, todayIn(zone));
  if (!inForce) return NOT_THERE;
  const write = (day: string) => formatDate(day, me.profile?.dateFormat ?? "dd/mm/yyyy", zone);
  const parts = (await readParts([inForce.id])).get(inForce.id) ?? [];
  const since = write(inForce.effectiveDate!);
  return {
    parts,
    since,
    dates:
      policy.kind === "policy"
        ? {
            effective: since,
            // The review date is the one of the policy today: a version already replaced by a coming one has none.
            review: inForce.id === latest?.id && policy.nextReview ? write(policy.nextReview) : null,
            amendments: amendmentsOf(inForce, write),
          }
        : null,
  };
}
