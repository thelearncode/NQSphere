import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth, requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { todayIn } from "@/lib/time-zones";
import { BackLink, PageTitle } from "@/components/app-shell/page-parts";
import { ProcedureEditor, type EditorProps } from "@/components/procedures/procedure-editor";
import { readFamilies, readTypes } from "@/lib/helpdesk/read";
import { readOverview } from "@/lib/procedures/overview";
import { readServiceRoles } from "@/lib/procedures/read";
import { bringUpToDate, EMPTY_CONTENT, guideWords, startFrom } from "@/lib/procedures/types";
import { addYear } from "@/lib/policies/types";

/** The editor of a procedure: a new one by hand (no ref) or the next version of one. */
export async function EditorPage({ procedureRef }: { procedureRef: string | null }) {
  const me = await requireAuth(AUTH.GOVERNANCE_PROCEDURES);
  if (!me.service || !hasAuth(me, AUTH.GOVERNANCE_PROCEDURES_MANAGE)) notFound();
  const today = todayIn(timeZoneOf(me));

  const [procedures, roleOptions, types, families] = await Promise.all([
    procedureRef ? readOverview(me.service.id, true) : [],
    readServiceRoles(),
    hasAuth(me, AUTH.COMMUNICATION_HELPDESK) ? readTypes() : null,
    hasAuth(me, AUTH.COMMUNICATION_HELPDESK) ? readFamilies() : [],
  ]);
  const procedure = procedures.find((p) => p.ref === procedureRef) ?? null;
  if (procedureRef && (!procedure || procedure.row?.archived)) notFound();

  const { guide = null, draft = null, published = null } = procedure ?? {};
  // The draft if there is one; otherwise the published version; otherwise what the app writes.
  const from = draft?.content ?? published?.content ?? (guide ? startFrom(guide) : EMPTY_CONTENT);
  const content = guide ? bringUpToDate(from, guide) : from;
  const nextVersion = (published?.version ?? 0) + 1;
  const title = guide?.title ?? draft?.title ?? procedure?.title ?? "";
  const review = procedure?.row?.reviewDate;

  const props: EditorProps = {
    id: procedure?.id ?? null,
    appKey: guide?.key ?? null,
    initialTitle: title,
    initialArea: guide?.area ?? draft?.area ?? procedure?.area ?? "",
    content,
    published: published?.content ?? null,
    current: guide ? Object.fromEntries(guide.steps.map((s) => [s.key, guideWords(s)])) : null,
    initialRoles: procedure?.roles ?? ["SERVICE_ADMIN", "COORDINATOR", "EDUCATOR"],
    roleOptions,
    nextVersion,
    initialReview: review && review > today ? review : addYear(today),
    hasDraft: draft !== null,
    helpdesk: types?.ok ? { types: types.data, families, serviceId: me.service.id } : null,
  };

  return (
    <>
      <BackLink href="/governance/procedures" label="Procedures" />
      <PageTitle
        title={procedure ? `${title}: edit` : "New procedure"}
        subtitle={
          published
            ? `Draft of version ${nextVersion}. The team keeps reading version ${published.version} until you publish.`
            : guide
              ? "NQSphere wrote how the app works. Change what you need and add the rest of your procedure."
              : "Nobody sees it until you publish."
        }
      />
      {/* A published version starts the editor again from it. */}
      <ProcedureEditor key={published?.id ?? "first"} {...props} />
    </>
  );
}
