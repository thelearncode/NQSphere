import { Suspense } from "react";
import { PageLoading } from "@/components/app-shell/page-parts";
import { PlansList } from "@/components/care-plans/plans-page";

// Care -> Court Order (docs/base-court-order.md, NQSphere; mockup nqsphere-care-court-order.html).
// The screens are the common ones of the plans of the child (components/care-plans).

export default function Page({ searchParams }: { searchParams: Promise<{ child?: string; view?: string }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <PlansList kindKey="court_order" searchParams={searchParams} />
    </Suspense>
  );
}
