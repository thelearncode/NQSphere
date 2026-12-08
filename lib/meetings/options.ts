import "server-only";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth, timeZoneOf, type CurrentUser } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import { todayIn } from "@/lib/time-zones";
import { readPolicies } from "@/lib/policies/read";
import { labelOf, standingOf } from "@/lib/policies/types";
import { readMeetings, readTeam } from "@/lib/meetings/read";
import type { DecisionOptions } from "@/components/meetings/decision-form";

/** What "Record a decision" offers to choose, for the person logged in. */
export async function readDecisionOptions(me: CurrentUser): Promise<DecisionOptions> {
  const serviceId = me.service!.id;
  const zone = timeZoneOf(me);
  const today = todayIn(zone);
  const format = me.profile?.dateFormat ?? "dd/mm/yyyy";
  const [team, meetings, policies] = await Promise.all([
    readTeam(),
    readMeetings(serviceId),
    hasAuth(me, AUTH.GOVERNANCE_POLICIES) ? readPolicies(serviceId, "policy") : [],
  ]);
  return {
    serviceId,
    meId: me.id,
    today,
    team,
    policies: policies
      .filter((p) => !p.archived && standingOf(p.versions, today).latest)
      .map((p) => ({ id: p.id, label: labelOf(p) })),
    meetings: meetings
      .filter((m) => m.heldOn <= today)
      .slice(0, 50)
      .map((m) => ({ id: m.id, heldOn: m.heldOn, label: `${m.title} · ${formatDate(m.heldOn, format, zone)}` })),
  };
}
