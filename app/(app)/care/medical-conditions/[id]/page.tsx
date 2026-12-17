import { Suspense } from "react";
import { PageLoading } from "@/components/app-shell/page-parts";
import { PlanDetail } from "@/components/care-plans/plans-page";

// One plan of Care -> Medical Conditions: the common page of the plans of the child (components/care-plans).

export default function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ v?: string }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <PlanDetail kindKey="medical_condition" params={params} searchParams={searchParams} />
    </Suspense>
  );
}
