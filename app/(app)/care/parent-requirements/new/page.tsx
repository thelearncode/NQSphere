import { Suspense } from "react";
import { PageLoading } from "@/components/app-shell/page-parts";
import { RequirementNew } from "@/components/care-plans/requirement-page";

export default function Page({ searchParams }: { searchParams: Promise<{ child?: string; renew?: string }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <RequirementNew searchParams={searchParams} />
    </Suspense>
  );
}
