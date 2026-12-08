import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Paperclip } from "lucide-react";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth, requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { formatDate, formatDateTime } from "@/lib/date-format";
import { BackLink, PageLoading, PageTitle, Panel, Pill } from "@/components/app-shell/page-parts";
import { HOW_ICONS } from "@/components/meetings/how-icons";
import { DecisionActions } from "@/components/meetings/decision-actions";
import { ActionButton } from "@/components/meetings/action-form";
import { ActionList } from "@/components/meetings/action-list";
import { signPaths } from "@/lib/files/sign";
import { actionRows } from "@/lib/meetings/action-rows";
import { readDecisionOptions } from "@/lib/meetings/options";
import { readActions, readDecision, readDecisionChanges, readDecisions } from "@/lib/meetings/read";
import { BASE_PATH, HOWS, standingOfDecision, type Decision } from "@/lib/meetings/types";

// One decision: why, how it was made and its proof, what has to be done, and its history.
type Props = { params: Promise<{ id: string }> };

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-3 border-b border-nq-line py-2 text-[13px] last:border-0">
      <span className="whitespace-nowrap text-nq-ink2">{label}</span>
      <span className="text-right">{children}</span>
    </div>
  );
}

async function DecisionPage({ params }: Props) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const me = await requireAuth(AUTH.GOVERNANCE_MEETINGS_AND_DECISIONS);
  const [decision, all] = await Promise.all([readDecision(id), me.service ? readDecisions(me.service.id) : []]);
  if (!me.service || !decision || !decision.saved || !all.some((d) => d.id === id)) notFound();

  const zone = timeZoneOf(me);
  const format = me.profile?.dateFormat ?? "dd/mm/yyyy";
  const write = (d: string) => formatDate(d, format, zone);
  const [options, actions, changes, links] = await Promise.all([
    readDecisionOptions(me),
    readActions({ decisionId: id }),
    readDecisionChanges(id),
    signPaths(
      `${me.service.id}/decisions/`,
      decision.files.map((f) => f.path),
    ),
  ]);

  const replacedBy = all.find((d) => d.saved && d.replaces === id);
  const replaces = decision.replaces ? all.find((d) => d.id === decision.replaces) : undefined;
  const standing = standingOfDecision(decision, Boolean(replacedBy), options.today);
  const policy = options.policies.find((p) => p.id === decision.policyId);
  const meeting = options.meetings.find((m) => m.id === decision.meetingId);
  const Icon = HOW_ICONS[decision.how];
  const hasProof = decision.evidence || decision.files.length > 0 || decision.people.length > 0 || decision.emailedAt || meeting;

  const link = (d: Decision) => (
    <Link href={`${BASE_PATH}/decisions/${d.id}`} className="text-nq-acc hover:underline">
      {d.number} · {d.title}
    </Link>
  );

  return (
    <>
      <BackLink href={BASE_PATH} label="Decisions" />
      <PageTitle
        title={decision.title}
        subtitle={[decision.number, decision.confidential ? "Confidential" : ""].filter(Boolean).join(" · ")}
        beside={
          standing === "replaced" ? (
            <Pill>Replaced</Pill>
          ) : standing === "review" ? (
            <Pill tone="warn">To review</Pill>
          ) : (
            <Pill tone="ok">In place</Pill>
          )
        }
      />
      <DecisionActions
        id={id}
        options={options}
        replaced={Boolean(replacedBy)}
        hasReview={decision.reviewOn !== null}
        current={{
          title: decision.title,
          why: decision.why,
          topic: decision.topic,
          evidence: decision.evidence,
          files: decision.files,
          aboutId: decision.aboutId ?? "",
          policyId: decision.policyId ?? "",
          confidential: decision.confidential,
        }}
        paper={{
          service: me.service.name,
          title: decision.title,
          line: `${decision.number} · decided on ${write(decision.decidedOn!)} by ${decision.decidedByName} · ${HOWS[decision.how]}`,
          sections: [
            { title: "Why", lines: [decision.why] },
            ...(replacedBy ? [{ title: "Replaced by", lines: [`${replacedBy.number} · ${replacedBy.title}`] }] : []),
            ...(decision.evidence ? [{ title: "Notes", lines: [decision.evidence] }] : []),
            ...(actions.length
              ? [{ title: "Actions", lines: actions.map((a) => `${a.title} · ${a.assigneeName}${a.due ? ` · ${write(a.due)}` : ""}${a.doneAt ? " · done" : ""}`) }]
              : []),
          ],
        }}
      />

      {replacedBy && <Panel className="mb-4 text-sm">This is not what applies today. It was replaced by {link(replacedBy)}.</Panel>}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <Panel>
            <p className="mb-2 text-sm font-medium">Why</p>
            <p className="whitespace-pre-line text-sm leading-relaxed">{decision.why}</p>
          </Panel>
          {hasProof && (
            <Panel>
              <p className="mb-2 flex items-center gap-2 text-sm font-medium">
                <Icon className="size-4 text-nq-ink2" strokeWidth={1.75} />
                {HOWS[decision.how]} · {write(decision.decidedOn!)}
              </p>
              {meeting && (
                <p className="mb-2 text-[13px]">
                  <Link href={`${BASE_PATH}/meetings/${meeting.id}`} className="text-nq-acc hover:underline">
                    {meeting.label}
                  </Link>
                </p>
              )}
              {decision.people.length > 0 && <p className="mb-2 text-[13px] text-nq-ink3">With {decision.people.map((p) => p.name).join(", ")}</p>}
              {decision.evidence && (
                <p className="whitespace-pre-line border-l-[3px] border-nq-line2 pl-3.5 text-[13px] leading-relaxed text-nq-ink2">{decision.evidence}</p>
              )}
              {decision.files.map((f) => (
                <p key={f.path} className="mt-2 flex items-center gap-1.5 text-[13px]">
                  <Paperclip className="size-3.5 text-nq-ink3" strokeWidth={1.75} />
                  {links[f.path] ? (
                    <a href={links[f.path]} target="_blank" rel="noreferrer" className="text-nq-acc hover:underline">
                      {f.name}
                    </a>
                  ) : (
                    f.name
                  )}
                </p>
              ))}
              {decision.emailedAt && (
                <p className="mt-3 rounded-lg bg-nq-okbg px-3 py-2 text-[13px] text-nq-ok">
                  Emailed to {decision.emailedTo} on {formatDateTime(decision.emailedAt, format, zone)}
                </p>
              )}
            </Panel>
          )}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-medium">Actions</p>
              <ActionButton team={options.team} label="Add an action" decisionId={id} />
            </div>
            <ActionList id="decision-actions" rows={actionRows(actions, { today: options.today, write })} manages show={{ who: true, from: false }} />
          </div>
        </div>

        <div className="space-y-4">
          <Panel>
            <Fact label="Decided by">{decision.decidedByName}</Fact>
            <Fact label="Decided on">{write(decision.decidedOn!)}</Fact>
            <Fact label="Written here">
              {write(decision.createdAt)} by {decision.createdByName}
            </Fact>
            <Fact label="Topic">{decision.topic}</Fact>
            {decision.aboutName && <Fact label="About">{decision.aboutName}</Fact>}
            {policy && hasAuth(me, AUTH.GOVERNANCE_POLICIES) && (
              <Fact label="Policy">
                <Link href={`/governance/policies/${policy.id}`} className="text-nq-acc hover:underline">
                  {policy.label}
                </Link>
              </Fact>
            )}
            {decision.reviewOn && <Fact label="Review on">{write(decision.reviewOn)}</Fact>}
          </Panel>
          <Panel>
            <p className="mb-2 text-sm font-medium">History</p>
            <ul className="space-y-2 text-[13px]">
              {replacedBy && <li>Replaced by {link(replacedBy)}</li>}
              {changes.map((c) => (
                <li key={c.id}>
                  {c.what}
                  <span className="block text-xs text-nq-ink3">
                    {c.by} · {write(c.at)}
                  </span>
                </li>
              ))}
              {replaces && <li>It replaces {link(replaces)}</li>}
              {!replacedBy && !replaces && changes.length === 0 && (
                <li className="text-nq-ink3">Nothing has changed it. If another decision replaces it, it shows here.</li>
              )}
            </ul>
          </Panel>
        </div>
      </div>
    </>
  );
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<PageLoading />}>
      <DecisionPage params={params} />
    </Suspense>
  );
}
