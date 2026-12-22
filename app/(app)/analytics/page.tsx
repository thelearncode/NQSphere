import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { formatDateTime } from "@/lib/date-format";
import { getReadiness } from "@/lib/readiness/engine";
import { PageLoading, PageTitle } from "@/components/app-shell/page-parts";
import { ReadinessBoard } from "@/components/readiness/board";

// Analytics opens on Readiness (Irene, 21/12/2026: "ok al nombre de readiness"; docs/base-readiness.md): is everything in
// order for a visit today? The same page for every role with ANALYTICS.VIEW: the Service Admin sees the whole service, a
// coordinator only her educators (what each menu lets her read).
async function ReadinessPage() {
  const me = await requireAuth(AUTH.ANALYTICS);
  if (!me.service) notFound();
  const data = await getReadiness();
  const timeZone = timeZoneOf(me);
  const dateFormat = me.profile?.dateFormat ?? "dd/mm/yyyy";
  return (
    <>
      <PageTitle title="Readiness" subtitle="Is everything in order for a visit today? Checked live across people and children." />
      <p className="mb-4 text-[13px] text-nq-ink2">
        Covers: <span className="font-medium text-nq-ink">{data.whole ? "The whole service" : "Your educators only"}</span>
        <span className="ml-3 text-nq-ink3">As of {formatDateTime(new Date(), dateFormat, timeZone)}</span>
      </p>
      <ReadinessBoard data={data} />
      {data.failed.length > 0 && (
        <p className="mt-4 text-xs text-nq-bad">Could not read {data.failed.join(", ")}: those checks are missing from the page. Try again later.</p>
      )}
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <ReadinessPage />
    </Suspense>
  );
}
