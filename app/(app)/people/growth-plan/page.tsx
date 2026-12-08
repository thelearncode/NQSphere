import { Suspense } from "react";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth } from "@/lib/auth/current-user";
import { PageLoading, PageTitle, Panel } from "@/components/app-shell/page-parts";
import { PlanPage } from "@/components/growth/plan-page";
import { StartPlan } from "@/components/growth/start-plan";
import { readPlansOf } from "@/lib/growth/read";

// People -> Growth Plan: the plan of the person logged in (docs/base-growth-plan.md). With an open plan, it opens; without,
// they can start it. Their coordinator sees the same plan from Growth Plans.
async function MyGrowthPlan() {
  const me = await requireAuth(AUTH.PEOPLE_GROWTH_PLAN);
  const plans = await readPlansOf(me.id);
  const open = plans.find((p) => p.status === "open");
  // Plans come newest first: the last one closed, to read (with the button for the next one under it).
  const last = open ? undefined : plans.find((p) => p.status === "closed");
  return (
    <>
      <PageTitle
        title="Growth Plan"
        subtitle="Assess your own practice, make an improvement plan with your coordinator and follow it up."
      />
      {open ? (
        <PlanPage planId={open.id} me={me} />
      ) : (
        <>
          <Panel className="max-w-xl space-y-3">
            <p className="font-medium">You don&apos;t have an open Growth Plan.</p>
            <p className="text-[13px] text-nq-ink2">
              You start with a self-assessment of your practice. Then you and your coordinator set goals and actions,
              and both can add notes along the way. There is no fixed period: the plan lasts until your coordinator
              closes it.
            </p>
            {last && (
              <p className="text-[13px] text-nq-ink2">
                Your unfinished goals from your last plan come into the new one.
              </p>
            )}
            <StartPlan educators={[{ id: me.id, name: me.profile?.fullName ?? "" }]} label="Start my Growth Plan" />
          </Panel>
          {last && (
            <div className="mt-8 space-y-3">
              <h2 className="text-base font-medium">Your last plan</h2>
              <PlanPage planId={last.id} me={me} />
            </div>
          )}
        </>
      )}
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <MyGrowthPlan />
    </Suspense>
  );
}
