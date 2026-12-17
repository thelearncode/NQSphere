import { Suspense } from "react";
import { PageLoading } from "@/components/app-shell/page-parts";
import { PlansList } from "@/components/care-plans/plans-page";

// Care -> Medical Conditions (docs/base-medical-condition.md, NQSphere; mockup nqsphere-care-medical-conditions.html).
// The screens are the common ones of the plans of the child (components/care-plans).

export default function Page({ searchParams }: { searchParams: Promise<{ child?: string; view?: string }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <PlansList kindKey="medical_condition" searchParams={searchParams} />
    </Suspense>
  );
}
