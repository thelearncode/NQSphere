import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth, requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { todayIn } from "@/lib/time-zones";
import { PageLoading, PageTitle } from "@/components/app-shell/page-parts";
import { ProcedureList, type ProcedureRow } from "@/components/procedures/procedure-list";
import { readOverview, type ProcedureItem } from "@/lib/procedures/overview";
import { readServiceRoles } from "@/lib/procedures/read";

// Governance -> Procedures (docs/base-procedimientos.md). One screen for every role: what each one sees and can do comes
// from their codes and the roles ticked on each procedure, and the database checks it.

function stateOf(p: ProcedureItem, today: string): ProcedureRow["state"] {
  if (p.row?.archived) return { label: "Archived", tone: "neutral" };
  if (!p.published) return p.appKey ? { label: "To review", tone: "accent" } : { label: "Draft", tone: "neutral" };
  if (p.changes) return { label: "Change waiting", tone: "warn" };
  if (!p.appKey && p.row?.reviewDate && p.row.reviewDate <= today) return { label: "Review overdue", tone: "bad" };
  if (p.draft) return { label: "Published · draft open", tone: "accent" };
  return { label: "Published", tone: "ok" };
}

async function ProceduresPage() {
  const me = await requireAuth(AUTH.GOVERNANCE_PROCEDURES);
  if (!me.service) notFound();
  const manages = hasAuth(me, AUTH.GOVERNANCE_PROCEDURES_MANAGE);
  const today = todayIn(timeZoneOf(me));

  const [procedures, roleOptions] = await Promise.all([readOverview(me.service.id, manages), readServiceRoles()]);

  const rows = procedures.map(
    (p): ProcedureRow => ({
      ref: p.ref,
      id: p.id,
      appKey: p.appKey,
      title: p.title,
      area: p.area,
      from: p.appKey ? "NQSphere" : me.service!.name,
      roles: p.roles,
      version: p.published?.version ?? null,
      state: stateOf(p, today),
      archived: Boolean(p.row?.archived),
      toEdit: manages && !p.row?.archived && (!p.published || p.changes !== null),
    }),
  );

  return (
    <>
      <PageTitle title="Procedures" subtitle={`How we work in ${me.service.name}, step by step.`} />
      <ProcedureList rows={rows} roleOptions={roleOptions} manages={manages} />
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <ProceduresPage />
    </Suspense>
  );
}
