import Link from "next/link";
import { notFound } from "next/navigation";
import { formatDate } from "@/lib/date-format";
import { BackLink, PageTitle, Panel, Pill } from "@/components/app-shell/page-parts";
import { NotReady } from "@/components/procedures/list-screen";
import { ProcedureActions } from "@/components/procedures/procedure-actions";
import { WithDiagram } from "@/components/procedures/procedure-diagram";
import { ProcedureText, type ShownStep } from "@/components/procedures/procedure-text";
import { readOverview } from "@/lib/procedures/overview";
import { paperOf } from "@/lib/procedures/paper";
import { readServiceRoles } from "@/lib/procedures/read";
import type { ProcedureScope } from "@/lib/procedures/scope";
import { flowOf, startFrom, wordsOf } from "@/lib/procedures/types";

// One procedure as the team reads it: the published version. "?v=" shows an old one. Before the first version, who
// writes it sees here what is waiting to be completed. For the service and for NQSphere (lib/procedures/scope.ts).

export async function ProcedureViewScreen({ scope, procedureRef, v }: { scope: ProcedureScope; procedureRef: string; v?: string }) {
  const { me, serviceId, serviceName, platform, manages, base } = scope;
  const write = (d: string) => formatDate(d, me.profile?.dateFormat ?? "dd/mm/yyyy", scope.zone);

  const [procedures, roleOptions] = await Promise.all([readOverview(serviceId, manages, platform), readServiceRoles()]);
  const procedure = procedures.find((p) => p.ref === procedureRef);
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
        ...(platform ? [serviceName] : []),
        `Version ${shown.version}`,
        `published ${write(shown.publishedAt!)}`,
        ...(manages && !procedure.appKey && procedure.row?.reviewDate ? [`next review ${write(procedure.row.reviewDate)}`] : []),
      ].join(" · ")
    : platform
      ? `${serviceName} · Not published yet: the service does not see it.`
      : "Not published yet: the team does not see it.";

  return (
    <>
      <BackLink href={base} label="Procedures" />
      <PageTitle title={title} subtitle={subtitle} beside={procedure.row?.archived ? <Pill>Archived</Pill> : undefined} />
      {!scope.ready && <NotReady />}
      <ProcedureActions
        base={base}
        target={{
          serviceId: platform ? serviceId : undefined,
          id: procedure.id,
          appKey: procedure.appKey,
          title: procedure.title,
          area: procedure.area,
          roles: procedure.roles,
        }}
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
        paper={shown ? paperOf(procedure, shown, { serviceName, roleOptions, write }) : null}
      />

      {manages && procedure.changes && !old && (
        <Panel className="mb-4 text-sm">
          The app has changed since this version was published.{" "}
          <Link className="text-nq-acc hover:underline" href={`${base}/${procedureRef}/edit`}>
            Review the change
          </Link>
        </Panel>
      )}
      {old && (
        <Panel className="mb-4 text-sm">
          You are looking at version {asked!.version}.{" "}
          <Link className="text-nq-acc hover:underline" href={`${base}/${procedureRef}`}>
            Back to the one published
          </Link>
        </Panel>
      )}

      <WithDiagram steps={steps} flow={flow}>
        <Panel>
          <ProcedureText intro={content.intro} steps={steps} />
        </Panel>
      </WithDiagram>
    </>
  );
}
