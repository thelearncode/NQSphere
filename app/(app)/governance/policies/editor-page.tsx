import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { todayIn } from "@/lib/time-zones";
import { BackLink, PageTitle } from "@/components/app-shell/page-parts";
import { PolicyEditor, type EditorSection } from "@/components/policies/policy-editor";
import { readNotes, readParts, readPolicy, readSections } from "@/lib/policies/read";
import { labelOf, standingOf } from "@/lib/policies/types";

/** The editor of a policy: a new one (no id) or the next version of one. */
export async function EditorPage({ id }: { id: string | null }) {
  const me = await requireAuth(AUTH.GOVERNANCE_POLICIES_MANAGE);
  if (!me.service) notFound();
  const today = todayIn(timeZoneOf(me));
  const policy = id ? await readPolicy(id) : null;
  if (id && (!policy || policy.serviceId !== me.service.id || policy.archived)) notFound();

  const standing = standingOf(policy?.versions ?? [], today);
  // The draft if there is one; otherwise the last published, to start the next version from it.
  const from = standing.draft ?? standing.latest;
  const kind = policy?.kind ?? "policy";
  const [sections, parts, notes] = await Promise.all([
    readSections(me.service.id),
    readParts(from ? [from.id] : []),
    id ? readNotes({ policyId: id }) : [],
  ]);
  const written = (from && parts.get(from.id)) || [];

  let editors: EditorSection[];
  if (kind === "opening") {
    editors = [{ s: null, t: "", d: written[0]?.d ?? null }];
  } else {
    editors = sections.map((s) => ({ s: s.id, t: s.title, d: written.find((p) => p.s === s.id)?.d ?? null }));
    // Text in a section that is no longer in the skeleton is not lost: it stays at the end.
    for (const p of written) if (!sections.some((s) => s.id === p.s)) editors.push({ s: p.s, t: p.t, d: p.d });
  }
  const nextVersion = (standing.latest?.version ?? 0) + 1;

  return (
    <>
      <BackLink href={id ? `/governance/policies/${id}` : "/governance/policies"} label={from ? labelOf(from) : "Policies"} />
      <PageTitle
        title={id ? `Edit: ${from ? labelOf(from) : ""}` : "New policy"}
        subtitle={
          standing.latest
            ? `Draft of version ${nextVersion}. People keep seeing version ${standing.latest.version} until you publish.`
            : "Nobody sees it until you publish."
        }
      />
      <PolicyEditor
        // A new draft saved changes the address: the editor starts again from what was saved.
        key={from?.id ?? "new"}
        serviceId={me.service.id}
        policyId={id}
        kind={kind}
        initialNumber={from?.number ?? ""}
        initialTitle={from?.title ?? policy?.title ?? ""}
        sections={editors}
        nextVersion={nextVersion}
        notes={notes.filter((n) => n.status === "pending").map((n) => ({ id: n.id, note: n.note, by: n.createdByName }))}
        today={today}
      />
    </>
  );
}
