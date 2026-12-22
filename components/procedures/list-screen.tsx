import { todayIn } from "@/lib/time-zones";
import { BackLink, PageTitle, Panel } from "@/components/app-shell/page-parts";
import { ProcedureList, type ProcedureRow } from "@/components/procedures/procedure-list";
import { readOverview, type ProcedureItem } from "@/lib/procedures/overview";
import { readServiceRoles } from "@/lib/procedures/read";
import type { ProcedureScope } from "@/lib/procedures/scope";

// The list of procedures of a service, for its own people and for NQSphere (lib/procedures/scope.ts).

function stateOf(p: ProcedureItem, today: string, platform: boolean): ProcedureRow["state"] {
  if (p.row?.archived) return { label: "Archived", tone: "neutral" };
  if (!p.published) {
    if (!p.appKey) return { label: "Draft", tone: "neutral" };
    return platform && !p.draft ? { label: "To publish", tone: "accent" } : { label: "Draft, not published", tone: "accent" };
  }
  if (p.changes) return { label: "Change waiting", tone: "warn" };
  if (!p.appKey && p.row?.reviewDate && p.row.reviewDate <= today) return { label: "Review overdue", tone: "bad" };
  if (p.draft) return { label: "Published · draft open", tone: "accent" };
  return { label: "Published", tone: "ok" };
}

/** Shown on the platform until the SQL that lets NQSphere publish for a service has been run. */
export function NotReady() {
  return (
    <Panel className="mb-4">
      <p className="text-sm text-nq-ink2">Publishing for a service is not ready yet: run its SQL in Supabase.</p>
    </Panel>
  );
}

export async function ProcedureListScreen({ scope }: { scope: ProcedureScope }) {
  const { serviceId, serviceName, platform, manages, base } = scope;
  const today = todayIn(scope.zone);
  const [procedures, roleOptions] = await Promise.all([readOverview(serviceId, manages, platform), readServiceRoles()]);

  const rows = procedures.map((p): ProcedureRow => {
    // NQSphere writes only the ones of the app; the service's own it reads.
    const writes = manages && !p.row?.archived && (!platform || p.appKey !== null);
    return {
      ref: p.ref,
      id: p.id,
      appKey: p.appKey,
      title: p.title,
      area: p.area,
      from: p.appKey ? "NQSphere" : serviceName,
      roles: p.roles,
      version: p.published?.version ?? null,
      state: stateOf(p, today, platform),
      archived: Boolean(p.row?.archived),
      toEdit: writes && (!p.published || p.changes !== null),
      intro: p.published?.content.intro || p.draft?.content.intro || p.guide?.intro || "",
      updated: p.published?.publishedAt?.slice(0, 10) ?? null,
      // The review date is the service's own, for the ones it wrote (as in the page of the procedure).
      review: p.appKey ? null : (p.row?.reviewDate ?? null),
      waiting: p.changes !== null,
    };
  });

  return (
    <>
      {platform && <BackLink href={`/platform/services/${serviceId}`} label={serviceName} />}
      <PageTitle
        title="Procedures"
        subtitle={
          platform
            ? `${serviceName}. You publish the ones of NQSphere; the service changes them and writes its own.`
            : `How we work in ${serviceName}, step by step.`
        }
      />
      {!scope.ready && <NotReady />}
      <ProcedureList
        rows={rows}
        roleOptions={roleOptions}
        manages={manages}
        base={base}
        serviceId={platform ? serviceId : undefined}
        dateFormat={scope.me.profile?.dateFormat ?? "dd/mm/yyyy"}
        timeZone={scope.zone}
      />
    </>
  );
}
