import { Suspense } from "react";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth, requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { PageLoading, PageTitle } from "@/components/app-shell/page-parts";
import { GrowthSettings } from "@/components/growth/growth-settings";
import { PlansList } from "@/components/growth/plans-list";
import { StartPlan } from "@/components/growth/start-plan";
import { educatorsWithoutOpenPlan, readPlanList } from "@/lib/growth/read";
import { readFlowOf } from "@/lib/growth/flow-read";
import { stepOf } from "@/lib/growth/flow";

// People -> Growth Plans: the plans of the educators of the person logged in (their coordinator), and who manages the team
// sees all (docs/base-growth-plan.md). The database decides which ones (RLS).
async function GrowthPlans() {
  const me = await requireAuth(AUTH.PEOPLE_GROWTH_PLANS);
  const [plans, free, flow] = await Promise.all([
    readPlanList(),
    me.service ? educatorsWithoutOpenPlan(me.service.id) : [],
    me.service ? readFlowOf(me.service.id) : null,
  ]);
  return (
    <>
      <PageTitle
        title="Growth Plans"
        subtitle="The self-assessments, goals and follow-up of the educators you coordinate."
        beside={
          flow && hasAuth(me, AUTH.PEOPLE_GROWTH_PLANS_MANAGE) ? (
            <GrowthSettings checkInMonths={flow.checkInMonths} familyMessage={flow.familyMessage} />
          ) : undefined
        }
      />
      <PlansList
        plans={plans}
        dateFormat={me.profile?.dateFormat ?? "dd/mm/yyyy"}
        timeZone={timeZoneOf(me)}
        selfAssessmentOn={flow ? stepOf(flow, "self_assessment").on : true}
        actions={free.length ? <StartPlan educators={free} label="Start a plan" /> : undefined}
      />
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <GrowthPlans />
    </Suspense>
  );
}
