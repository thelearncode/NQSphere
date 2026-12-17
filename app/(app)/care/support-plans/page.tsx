import { Suspense } from "react";
import { PageLoading } from "@/components/app-shell/page-parts";
import { PlansList } from "@/components/care-plans/plans-page";

// Care -> Support Plans (docs/base-individual-support.md, NQSphere; mockup nqsphere-care-support-plans.html).
// The screens are the common ones of the plans of the child (components/care-plans).

export default function Page({ searchParams }: { searchParams: Promise<{ child?: string; view?: string }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <PlansList kindKey="support" searchParams={searchParams} />
    </Suspense>
  );
}
