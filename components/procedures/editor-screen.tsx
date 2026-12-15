import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth } from "@/lib/auth/current-user";
import { todayIn } from "@/lib/time-zones";
import { BackLink, PageTitle, Panel } from "@/components/app-shell/page-parts";
import { NotReady } from "@/components/procedures/list-screen";
import { ProcedureEditor, type EditorProps } from "@/components/procedures/procedure-editor";
import { readFamilies, readTypes } from "@/lib/helpdesk/read";
import { readOverview } from "@/lib/procedures/overview";
import { readServiceRoles } from "@/lib/procedures/read";
import type { ProcedureScope } from "@/lib/procedures/scope";
import { bringUpToDate, EMPTY_CONTENT, guideWords, startFrom } from "@/lib/procedures/types";
import { addYear } from "@/lib/policies/types";

/** The editor of a procedure: a new one by hand (no ref) or the next version of one. */
export async function EditorScreen({ scope, procedureRef }: { scope: ProcedureScope; procedureRef: string | null }) {
  const { me, serviceId, serviceName, platform, manages, base } = scope;
  // NQSphere writes the ones of the app; a procedure from nothing is the service's.
  if (!manages || (platform && !procedureRef)) notFound();
  const today = todayIn(scope.zone);
  const asks = !platform && hasAuth(me, AUTH.COMMUNICATION_HELPDESK);

  const [procedures, roleOptions, types, families] = await Promise.all([
    procedureRef ? readOverview(serviceId, true, platform) : [],
    readServiceRoles(),
    asks ? readTypes() : null,
    asks ? readFamilies() : [],
  ]);
  const procedure = procedures.find((p) => p.ref === procedureRef) ?? null;
  if (procedureRef && (!procedure || procedure.row?.archived || (platform && !procedure.appKey))) notFound();

  const { guide = null, draft = null, published = null } = procedure ?? {};
  // The draft if there is one; otherwise the published version; otherwise what the app writes.
  const from = draft?.content ?? published?.content ?? (guide ? startFrom(guide) : EMPTY_CONTENT);
  // Only NQSphere brings in what the app changed; the service changes what was published for it.
  const content = guide && platform ? bringUpToDate(from, guide) : from;
  const nextVersion = (published?.version ?? 0) + 1;
  const title = guide?.title ?? draft?.title ?? procedure?.title ?? "";
  const review = procedure?.row?.reviewDate;
  // The other side may have published since this draft was saved: publishing it would leave that out.
  const behind = Boolean(draft && published && draft.createdAt < published.publishedAt!);

  const props: EditorProps = {
    base,
    serviceId: platform ? serviceId : undefined,
    serviceName,
    id: procedure?.id ?? null,
    appKey: guide?.key ?? null,
    guide,
    initialTitle: title,
    initialArea: guide?.area ?? draft?.area ?? procedure?.area ?? "",
    content,
    published: published?.content ?? null,
    current: guide && platform ? Object.fromEntries(guide.steps.map((s) => [s.key, guideWords(s)])) : null,
    initialRoles: (platform ? draft?.roles : null) ?? procedure?.roles ?? ["SERVICE_ADMIN", "COORDINATOR", "EDUCATOR"],
    roleOptions,
    nextVersion,
    initialReview: review && review > today ? review : addYear(today),
    hasDraft: draft !== null,
    helpdesk: types?.ok ? { types: types.data, families, serviceId } : null,
  };

  return (
    <>
      <BackLink href={base} label="Procedures" />
      <PageTitle
        title={procedure ? `${title}: edit` : "New procedure"}
        subtitle={
          published
            ? `Draft of version ${nextVersion}. ${platform ? serviceName : "The team"} keeps reading version ${published.version} until you publish.`
            : guide && platform
              ? `The app wrote how it works. Check it and make it ${serviceName}'s before you publish.`
              : "Nobody sees it until you publish."
        }
      />
      {!scope.ready && <NotReady />}
      {behind && (
        <Panel className="mb-4 text-sm">
          Version {published!.version} was published by {published!.byName} after this draft was saved. Publishing the draft
          replaces it: discard the draft to start from version {published!.version}.
        </Panel>
      )}
      {/* A published version starts the editor again from it. */}
      <ProcedureEditor key={published?.id ?? "first"} {...props} />
    </>
  );
}
