import { Suspense } from "react";
import { PageLoading } from "@/components/app-shell/page-parts";
import { RequirementDetail } from "@/components/care-plans/requirement-page";

export default function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ v?: string }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <RequirementDetail params={params} searchParams={searchParams} />
    </Suspense>
  );
}
