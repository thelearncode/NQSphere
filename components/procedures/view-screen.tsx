import Link from "next/link";
import { notFound } from "next/navigation";
import { formatDate } from "@/lib/date-format";
import { BackLink, PageTitle, Panel, Pill } from "@/components/app-shell/page-parts";
import { NotReady } from "@/components/procedures/list-screen";
import { ProcedureActions } from "@/components/procedures/procedure-actions";
import { ProcedurePage, type AboutLine } from "@/components/procedures/procedure-page";
import type { ShownStep } from "@/components/procedures/procedure-text";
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
    ? platform
      ? serviceName
      : undefined
    : platform
      ? `${serviceName} · Not published yet: the service does not see it.`
      : "Not published yet: the team does not see it.";

  // Who and when, on the right (Irene, 21/12/2026). The review date is the service's own, for the ones it wrote.
  const none = <span className="text-nq-ink3">—</span>;
  const about: AboutLine[] = [
    { label: "Area", value: procedure.area },
    { label: "Version", value: shown ? shown.version : none },
    { label: "Published", value: shown ? write(shown.publishedAt!) : none },
    ...(!procedure.appKey && procedure.row?.reviewDate ? [{ label: "Next review", value: write(procedure.row.reviewDate) }] : []),
    { label: "Comes from", value: procedure.appKey ? "NQSphere" : serviceName },
    ...(manages
      ? [
          {
            label: "Who can see it",
            value: roleOptions.filter((r) => procedure.roles.includes(r.code)).map((r) => r.name).join(", ") || "Nobody",
          },
        ]
      : []),
  ];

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

      {old && (
        <Panel className="mb-4 text-sm">
          You are looking at version {asked!.version}.{" "}
          <Link className="text-nq-acc hover:underline" href={`${base}/${procedureRef}`}>
            Back to the one published
          </Link>
        </Panel>
      )}

      <ProcedurePage
        intro={content.intro}
        steps={steps}
        flow={flow}
        about={about}
        aside={
          manages && procedure.changes && !old ? (
            <Panel>
              <h2 className="mb-1 text-sm font-medium">Waiting for you</h2>
              <p className="mb-3 text-[13px] text-nq-ink2">The app has changed since this version was published. Read what changed and decide.</p>
              <Link className="text-[13px] text-nq-acc hover:underline" href={`${base}/${procedureRef}/edit`}>
                Review the change
              </Link>
            </Panel>
          ) : undefined
        }
      />
    </>
  );
}
