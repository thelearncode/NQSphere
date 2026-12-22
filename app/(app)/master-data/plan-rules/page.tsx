import { Suspense } from "react";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth } from "@/lib/auth/current-user";
import { builtPlanKinds } from "@/lib/care-plans/kinds";
import { frameFor } from "@/lib/care-plans/read";
import { defaultRules, signaturesFixed } from "@/lib/care-plans/rules";
import { readStoredRules } from "@/lib/care-plans/rules-read";
import { PageLoading, PageTitle } from "@/components/app-shell/page-parts";
import { PlanRulesScreen, type RulesRow } from "@/components/care-plans/plan-rules-screen";

// Master Data -> Plan rules (docs/base-reglas-planes.md; boceto nqsphere-plan-rules.html; Irene, 19/12/2026): for each plan of
// the child, who can start it (the coordinator always can) and who signs the last version. Decided by the service.
async function PlanRulesPage() {
  const me = await requireAuth(AUTH.MASTER_DATA_PLAN_RULES);
  const serviceId = me.service?.id ?? "";
  const stored = await readStoredRules(serviceId);
  const rows: RulesRow[] = await Promise.all(
    builtPlanKinds().map(async (kind) => {
      const frame = await frameFor(kind, serviceId);
      const standard = defaultRules(kind, frame);
      const saved = stored.get(kind.key) ?? standard;
      return {
        key: kind.key,
        label: kind.label,
        standard,
        current: kind.noParent ? { ...saved, sign: { ...saved.sign, parent: false } } : saved,
        noParent: Boolean(kind.noParent),
        fixed: signaturesFixed(kind),
        acknowledgement: Boolean(kind.acknowledgement),
        design: frame.plan?.signers ?? ["parent", "educator", "service"],
      };
    }),
  );
  return (
    <>
      <PageTitle title="Plan rules" subtitle="For each document: who can start it, and who signs the last version." />
      <PlanRulesScreen rows={rows} />
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <PlanRulesPage />
    </Suspense>
  );
}
