import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth, requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import { BackLink, PageLoading, PageTitle, Panel, Pill } from "@/components/app-shell/page-parts";
import { ProcedureActions } from "@/components/procedures/procedure-actions";
import { ProcedureText, type ShownStep } from "@/components/procedures/procedure-text";
import { readOverview } from "@/lib/procedures/overview";
import { ProcedureDiagram } from "@/components/procedures/procedure-diagram";
import { flowOf, paperOf } from "@/lib/procedures/paper";
import { readServiceRoles } from "@/lib/procedures/read";
import { startFrom, wordsOf } from "@/lib/procedures/types";

// One procedure as the team reads it: the published version. "?v=" shows an old one. Before the first version, who
// manages sees here what is waiting to be completed.
type Props = { params: Promise<{ ref: string }>; searchParams: Promise<{ v?: string }> };

async function ProcedurePage({ params, searchParams }: Props) {
  const [{ ref }, { v }] = await Promise.all([params, searchParams]);
  const me = await requireAuth(AUTH.GOVERNANCE_PROCEDURES);
  if (!me.service) notFound();
  const manages = hasAuth(me, AUTH.GOVERNANCE_PROCEDURES_MANAGE);
  const zone = timeZoneOf(me);
  const write = (d: string) => formatDate(d, me.profile?.dateFormat ?? "dd/mm/yyyy", zone);

  const [procedures, roleOptions] = await Promise.all([readOverview(me.service.id, manages), readServiceRoles()]);
  const procedure = procedures.find((p) => p.ref === ref);
  if (!procedure) notFound();

  const asked = manages && v ? procedure.history.find((x) => x.id === v) : undefined;
  const shown = asked ?? procedure.published;
  const content = shown?.content ?? procedure.draft?.content ?? (procedure.guide ? startFrom(procedure.guide) : null);
  if (!content) notFound();
  const title = procedure.guide ? procedure.title : (shown?.title ?? procedure.draft?.title ?? procedure.title);

  const old = Boolean(asked && asked.id !== procedure.published?.id);
  const changed = new Set(old ? [] : [...(procedure.changes?.changed ?? []), ...(procedure.changes?.removed ?? [])]);
  const steps = content.steps
    .filter((s) => !s.hidden)
    .map((s): ShownStep => ({ ...wordsOf(s), changed: s.app !== null && changed.has(s.app) }));
  const flow = flowOf(procedure.guide, content.steps.filter((s) => !s.hidden).map((s) => s.app));

  const subtitle = shown
    ? [
        `Version ${shown.version}`,
        `published ${write(shown.publishedAt!)}`,
        ...(manages && !procedure.appKey && procedure.row?.reviewDate ? [`next review ${write(procedure.row.reviewDate)}`] : []),
      ].join(" · ")
    : "Not published yet: the team does not see it.";

  return (
    <>
      <BackLink href="/governance/procedures" label="Procedures" />
      <PageTitle title={title} subtitle={subtitle} beside={procedure.row?.archived ? <Pill>Archived</Pill> : undefined} />
      <ProcedureActions
        target={{ id: procedure.id, appKey: procedure.appKey, title: procedure.title, area: procedure.area, roles: procedure.roles }}
        procedureRef={procedure.ref}
        roleOptions={roleOptions}
        manages={manages}
        archived={Boolean(procedure.row?.archived)}
        hasDraft={procedure.draft !== null}
        history={
          manages
            ? procedure.history.map((x) => ({
                id: x.id,
                version: x.version!,
                date: x.publishedAt!.slice(0, 10),
                dateText: write(x.publishedAt!),
                by: x.byName,
                note: x.note,
              }))
            : []
        }
        paper={shown ? paperOf(procedure, shown, { serviceName: me.service.name, roleOptions, write }) : null}
      />

      {manages && procedure.changes && !old && (
        <Panel className="mb-4 text-sm">
          The app has changed since this version was published.{" "}
          <Link className="text-nq-acc hover:underline" href={`/governance/procedures/${ref}/edit`}>
            Review the change
          </Link>
        </Panel>
      )}
      {old && (
        <Panel className="mb-4 text-sm">
          You are looking at version {asked!.version}.{" "}
          <Link className="text-nq-acc hover:underline" href={`/governance/procedures/${ref}`}>
            Back to the one published
          </Link>
        </Panel>
      )}

      {/* The diagram on screen too, beside the steps on a wide screen and under them on a narrow one (Irene,
          10/12/2026: "el diagrama también en la pantalla... no solo en la impresión"). */}
      {/* Its column is wide enough to read it at almost its real size (700 wide); never wider than that. */}
      <div className="grid items-start gap-4 2xl:grid-cols-[minmax(0,1fr)_44rem]">
        <Panel>
          <ProcedureText intro={content.intro} steps={steps} />
        </Panel>
        {(flow || steps.length > 1) && (
          <Panel className="max-w-[44rem]">
            <p className="mb-3 text-[13px] text-nq-ink2">Diagram of the steps</p>
            <ProcedureDiagram steps={steps} flow={flow} id="screen" />
          </Panel>
        )}
      </div>
    </>
  );
}

export default function Page({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<PageLoading />}>
      <ProcedurePage params={params} searchParams={searchParams} />
    </Suspense>
  );
}
