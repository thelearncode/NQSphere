import { Suspense } from "react";
import { PageLoading } from "@/components/app-shell/page-parts";
import { RequirementList } from "@/components/care-plans/requirement-page";

// Care -> Parent Requirements (docs/base-parent-requirements.md, NQSphere; mockup nqsphere-care-parent-requirements.html).

export default function Page({ searchParams }: { searchParams: Promise<{ child?: string; view?: string }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <RequirementList searchParams={searchParams} />
    </Suspense>
  );
}
