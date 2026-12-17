import { Suspense } from "react";
import { PageLoading } from "@/components/app-shell/page-parts";
import { PlanDetail } from "@/components/care-plans/plans-page";

// One plan of Care -> Support Plans: the common page of the plans of the child (components/care-plans).

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <PlanDetail kindKey="support" params={params} />
    </Suspense>
  );
}
