import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth, requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import { todayIn } from "@/lib/time-zones";
import { BackLink, PageLoading, PageTitle, Panel, Pill } from "@/components/app-shell/page-parts";
import { PolicyDates, PolicyText } from "@/components/policies/policy-text";
import { PolicyActions, type HistoryRow } from "@/components/policies/policy-actions";
import { NotesPanel, ReadCard, ReadersPanel } from "@/components/policies/policy-side";
import { readLatestReview } from "@/lib/policies/ai-read";
import { suggestionsLeft } from "@/lib/policies/ai-review";
import { paperPolicy } from "@/lib/policies/paper";
import { readNotes, readParts, readPendingReads, readPolicy, readReaders } from "@/lib/policies/read";
import { addYear, amendmentsOf, labelOf, reviewState, standingOf } from "@/lib/policies/types";

// One policy (or opening page): the version in force, and next to it what each person can do with it. "?v=" shows
// another version (the one waiting for its day, an old one).
type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ v?: string }> };

async function PolicyPage({ params, searchParams }: Props) {
  const [{ id }, { v }] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const me = await requireAuth(AUTH.GOVERNANCE_POLICIES);
  const policy = await readPolicy(id);
  if (!policy || policy.serviceId !== me.service?.id) notFound();
  const manages = hasAuth(me, AUTH.GOVERNANCE_POLICIES_MANAGE);
  const suggests = hasAuth(me, AUTH.GOVERNANCE_POLICIES_SUGGEST);

  const zone = timeZoneOf(me);
  const today = todayIn(zone);
  const format = me.profile?.dateFormat ?? "dd/mm/yyyy";
  const write = (d: string) => formatDate(d, format, zone);

  const { draft, inForce, upcoming, latest } = standingOf(policy.versions, today);
  const asked = v ? policy.versions.find((x) => x.id === v && x.kind === "publish" && x.publishedAt) : undefined;
  const shown = asked ?? inForce ?? latest ?? (manages ? draft : null);
  if (!shown) notFound();

  const [parts, notes, pending, readers, aiLast] = await Promise.all([
    readParts([shown.id]),
    manages || suggests ? readNotes({ policyId: id }) : [],
    readPendingReads(),
    manages && policy.versions.some((x) => x.askTeam) ? readReaders(id) : [],
    manages && !policy.archived ? readLatestReview(id, latest?.publishedAt ?? null) : null,
  ]);
  const aiReview = aiLast?.review;
  const toRead = pending.find((p) => p.policyId === id);
  const review = reviewState(policy.nextReview, today);
  const back = policy.kind === "opening" ? "/governance/policies/opening" : "/governance/policies";

  const history: HistoryRow[] = policy.versions
    .filter((x) => x.kind === "review" || x.publishedAt)
    .map((x) => ({
      id: x.id,
      what: x.kind === "review" ? "Reviewed, no changes" : `Version ${x.version}`,
      date: (x.publishedAt ?? x.createdAt).slice(0, 10),
      dateText: write(x.publishedAt ?? x.createdAt),
      by: x.createdByName,
      note: x.changeNote,
      href: x.kind === "review" ? null : `/governance/policies/${id}?v=${x.id}`,
    }));

  const subtitle =
    shown.publishedAt === null
      ? "Draft, not published yet"
      : [
          `Version ${shown.version}`,
          shown.effectiveDate! > today ? `in force from ${write(shown.effectiveDate!)}` : `in force since ${write(shown.effectiveDate!)}`,
          ...(manages && policy.nextReview ? [`next review ${write(policy.nextReview)}`] : []),
        ].join(" · ");

  return (
    <>
      <BackLink href={back} label={policy.kind === "opening" ? "Opening pages" : "Policies"} />
      <PageTitle
        title={labelOf(shown)}
        subtitle={subtitle}
        beside={
          policy.archived ? (
            <Pill>Archived</Pill>
          ) : manages && review === "overdue" ? (
            <Pill tone="bad">Review overdue</Pill>
          ) : manages && review === "soon" ? (
            <Pill tone="warn">Review soon</Pill>
          ) : undefined
        }
      />
      <PolicyActions
        policyId={id}
        manages={manages}
        archived={policy.archived}
        published={latest !== null}
        hasDraft={draft !== null}
        history={history}
        suggestedReview={addYear(today)}
        ai={
          aiReview && {
            toLookAt: suggestionsLeft(aiReview.suggestions, draft !== null),
            date: write(aiReview.createdAt),
          }
        }
        paper={
          shown.publishedAt === null
            ? null
            : {
                serviceName: me.service.name,
                manual: null,
                policies: [paperPolicy(policy, shown, parts.get(shown.id) ?? [], { today, manual: false, write })],
              }
        }
      />

      {manages && draft && latest && !policy.archived && (
        <Panel className="mb-4 text-sm">
          There is a draft that is not published. The team still sees version {inForce?.version ?? latest.version}: read it through with
          &quot;Continue the draft&quot; and publish it as usual.
        </Panel>
      )}
      {upcoming && shown.id !== upcoming.id && (
        <Panel className="mb-4 text-sm">
          A new version applies from {write(upcoming.effectiveDate!)}.{" "}
          <Link className="text-nq-acc hover:underline" href={`/governance/policies/${id}?v=${upcoming.id}`}>
            Read it
          </Link>
        </Panel>
      )}
      {asked && inForce && asked.id !== inForce.id && (
        <Panel className="mb-4 text-sm">
          You are looking at version {asked.version}.{" "}
          <Link className="text-nq-acc hover:underline" href={`/governance/policies/${id}`}>
            Back to the one in force
          </Link>
        </Panel>
      )}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Panel>
          <PolicyText parts={parts.get(shown.id) ?? []} />
          {policy.kind === "policy" && shown.publishedAt !== null && (
            <PolicyDates
              effective={write(shown.effectiveDate!)}
              // The review date is the one of the policy today: an old version has none.
              review={shown.id === latest?.id && policy.nextReview ? write(policy.nextReview) : null}
              amendments={amendmentsOf(shown, write)}
            />
          )}
        </Panel>
        <div>
          {toRead && <ReadCard versionId={toRead.versionId} effective={write(toRead.effectiveDate)} />}
          {(manages || suggests) && !policy.archived && (
            <NotesPanel
              policyId={id}
              manages={manages}
              notes={notes
                .filter((n) => manages || n.createdBy === me.id)
                .map((n) => ({
                  id: n.id,
                  note: n.note,
                  by: n.createdByName,
                  when: write(n.createdAt),
                  status: n.status,
                  version: n.resolvedVersion,
                }))}
            />
          )}
          {readers.length > 0 && (
            <ReadersPanel
              readers={readers.map((r) => ({
                id: r.personId,
                name: r.name,
                date: r.readAt?.slice(0, 10) ?? null,
                dateText: r.readAt ? write(r.readAt) : "",
              }))}
            />
          )}
        </div>
      </div>
    </>
  );
}

export default function Page({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<PageLoading />}>
      <PolicyPage params={params} searchParams={searchParams} />
    </Suspense>
  );
}
