import { Suspense } from "react";
import { PageLoading } from "@/components/app-shell/page-parts";
import { RiskPage, type RiskSearch } from "@/components/risk/risk-page";

// Safety -> Risk Assessments (docs/base-risk-assessments.md).

export default function Page({ searchParams }: { searchParams: Promise<RiskSearch> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <RiskPage searchParams={searchParams} />
    </Suspense>
  );
}
