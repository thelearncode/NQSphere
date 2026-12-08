import "server-only";
import { AUTH } from "@/lib/auth/codes";
import { getCurrentUser, hasAuth, timeZoneOf } from "@/lib/auth/current-user";
import { readPublished } from "@/lib/policies/read";
import { labelOf } from "@/lib/policies/types";
import { todayIn } from "@/lib/time-zones";
import type { PolicyLinks } from "./content";

// What the "Policy" block of a course needs from Policies (docs/base-cursos.md): the ones in force today, of the
// person's own service. A course never keeps their text: it opens the policy itself.

/** null: this person has no Policies (or its tables are not there yet), so the courses work as before. */
export async function policyLinks(): Promise<PolicyLinks | null> {
  const me = await getCurrentUser();
  if (!me?.service || !hasAuth(me, AUTH.GOVERNANCE_POLICIES)) return null;
  try {
    const { policies } = await readPublished(me.service.id, todayIn(timeZoneOf(me)));
    return Object.fromEntries(policies.map((x) => [x.policy.id, labelOf(x.version)]));
  } catch (error) {
    console.error("The course could not read the policies:", error);
    return null;
  }
}
