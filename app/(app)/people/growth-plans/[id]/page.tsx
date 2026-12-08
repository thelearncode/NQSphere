import { Suspense } from "react";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth } from "@/lib/auth/current-user";
import { BackLink, PageLoading, PageTitle } from "@/components/app-shell/page-parts";
import { PlanPage } from "@/components/growth/plan-page";

// One Growth Plan opened by the coordinator (or who manages the team): the same page the educator has.
async function GrowthPlanOf({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await requireAuth(AUTH.PEOPLE_GROWTH_PLANS);
  return (
    <>
      <BackLink href="/people/growth-plans" label="Growth Plans" />
      <PageTitle title="Growth Plan" />
      <PlanPage planId={id} me={me} />
    </>
  );
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <GrowthPlanOf params={params} />
    </Suspense>
  );
}
