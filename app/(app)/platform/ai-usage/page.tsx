import { Suspense } from "react";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth } from "@/lib/auth/current-user";
import { PageLoading, PageTitle, Panel } from "@/components/app-shell/page-parts";
import { AiUsageList } from "@/components/ai-credit/ai-usage-list";
import { readAiUses } from "@/lib/ai-credit/report";

// Platform -> AI usage (docs/base-ai-credit.md): what each use of the AI was charged and what it cost NQSphere.
async function Usage() {
  const me = await requireAuth(AUTH.PLATFORM_BILLING_MANAGE);
  const report = await readAiUses(me);
  return (
    <>
      <PageTitle title="AI usage" subtitle="What each use was charged and what it cost you." />
      {!report ? (
        <Panel className="max-w-xl">
          <p className="text-sm text-nq-ink2">The AI credit is not ready yet: run its SQL in Supabase.</p>
        </Panel>
      ) : (
        <>
          {!report.costsReady && (
            <p className="mb-3 text-[13px] text-nq-warn">The costs are not being kept yet: run their SQL in Supabase.</p>
          )}
          <AiUsageList uses={report.uses} />
          <p className="mt-3 text-[13px] text-nq-ink3">
            A line is red when what was charged, without GST, does not pay what Anthropic charged. Anthropic&apos;s figure is worked out
            from what each answer reports: check the month against the Anthropic console. Card and bank fees are not here.
          </p>
        </>
      )}
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <Usage />
    </Suspense>
  );
}
