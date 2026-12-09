import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth, requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import { todayIn } from "@/lib/time-zones";
import { PageLoading, Panel } from "@/components/app-shell/page-parts";
import { PolicyList, type PolicyRow } from "@/components/policies/policy-list";
import { readLastReviews } from "@/lib/policies/ai-read";
import { stillCounts, suggestionsLeft } from "@/lib/policies/ai-review";
import { readNotes, readPendingReads, readPolicies } from "@/lib/policies/read";
import { labelOf, reviewState, standingOf } from "@/lib/policies/types";
import { PoliciesHeader } from "./header";

// Governance -> Policies (docs/base-policies.md). One screen for every role: what each one sees and can do comes from
// their codes, and the database checks it.
async function PoliciesPage() {
  const me = await requireAuth(AUTH.GOVERNANCE_POLICIES);
  if (!me.service) notFound();
  const manages = hasAuth(me, AUTH.GOVERNANCE_POLICIES_MANAGE);
  const zone = timeZoneOf(me);
  const today = todayIn(zone);
  const format = me.profile?.dateFormat ?? "dd/mm/yyyy";
  const write = (d: string) => formatDate(d, format, zone);

  const [policies, notes, pending, aiReviews] = await Promise.all([
    readPolicies(me.service.id, "policy"),
    manages ? readNotes({ serviceId: me.service.id }) : [],
    readPendingReads(),
    manages ? readLastReviews(me.service.id) : null,
  ]);
  const waiting = new Set(pending.map((p) => p.policyId));
  const noteCount = new Map<string, number>();
  for (const n of notes) noteCount.set(n.policyId, (noteCount.get(n.policyId) ?? 0) + 1);

  let toReview = 0;
  const rows = policies.flatMap((p): PolicyRow[] => {
    const { draft, inForce, upcoming, latest } = standingOf(p.versions, today);
    if (!manages && !latest) return [];
    const shown = inForce ?? latest ?? draft;
    const review = reviewState(p.nextReview, today);
    const count = noteCount.get(p.id) ?? 0;
    if (!p.archived && latest && (review === "overdue" || review === "soon" || count)) toReview++;

    let status: PolicyRow["status"] = { label: "In force", tone: "ok" };
    if (p.archived) status = { label: "Archived", tone: "neutral" };
    else if (!latest) status = { label: "Draft", tone: "neutral" };
    else if (waiting.has(p.id)) status = { label: "To read", tone: "warn" };
    else if (upcoming) status = { label: `New version from ${write(upcoming.effectiveDate!)}`, tone: "accent" };
    else if (manages && review === "overdue") status = { label: "Review overdue", tone: "bad" };
    else if (manages && draft) status = { label: "In force · draft open", tone: "accent" };

    // Beside the status, not instead of it: a policy can have a draft open and suggestions still to look at.
    const ai = aiReviews?.get(p.id);
    const aiPending =
      !p.archived && !!ai && stillCounts(ai.createdAt, latest?.publishedAt ?? null) && suggestionsLeft(ai.suggestions, draft !== null) > 0;

    const date = manages ? p.nextReview : (shown?.effectiveDate ?? null);
    return [
      {
        id: p.id,
        number: shown?.number ?? p.number,
        title: shown?.title ?? p.title,
        status,
        aiPending,
        version: latest?.version ?? null,
        date,
        dateText: date ? write(date) : "",
        notes: count,
        archived: p.archived,
      },
    ];
  });

  return (
    <>
      <PoliciesHeader me={me} toReview={toReview} />
      {pending.length > 0 && (
        <Panel className="mb-4">
          <p className="mb-1.5 text-sm font-medium">
            {pending.length === 1 ? "A policy is" : `${pending.length} policies are`} waiting for you to read
          </p>
          <ul className="space-y-1 text-sm">
            {pending.map((p) => (
              <li key={p.versionId}>
                <Link href={`/governance/policies/${p.policyId}`} className="text-nq-acc hover:underline">
                  {labelOf(p)}
                </Link>
                <span className="ml-2 text-xs text-nq-ink3">in force from {write(p.effectiveDate)}</span>
              </li>
            ))}
          </ul>
        </Panel>
      )}
      <PolicyList rows={rows} manages={manages} />
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <PoliciesPage />
    </Suspense>
  );
}
