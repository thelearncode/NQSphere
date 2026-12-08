import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import { PageLoading } from "@/components/app-shell/page-parts";
import { DecisionList, type DecisionRow } from "@/components/meetings/decision-list";
import { readDecisionOptions } from "@/lib/meetings/options";
import { readDecisions } from "@/lib/meetings/read";
import { standingOfDecision, type Decision } from "@/lib/meetings/types";
import { MeetingsHeader } from "./header";

// Governance -> Meetings and Decisions (docs/base-reuniones.md). It opens on the decisions: what was decided, why and
// by whom.

const draftInput = (d: Decision) => ({
  id: d.id,
  title: d.title,
  why: d.why,
  how: d.how,
  topic: d.topic,
  decidedOn: d.decidedOn ?? "",
  decidedBy: d.decidedBy ?? "",
  people: d.people,
  evidence: d.evidence,
  files: d.files,
  aboutId: d.aboutId ?? "",
  policyId: d.policyId ?? "",
  reviewOn: d.reviewOn ?? "",
  confidential: d.confidential,
  replaces: d.replaces ?? "",
  meetingId: d.meetingId ?? "",
  itemId: d.itemId ?? "",
  actions: d.draftActions,
});

async function DecisionsPage() {
  const me = await requireAuth(AUTH.GOVERNANCE_MEETINGS_AND_DECISIONS);
  if (!me.service) notFound();
  const zone = timeZoneOf(me);
  const format = me.profile?.dateFormat ?? "dd/mm/yyyy";
  const write = (d: string) => formatDate(d, format, zone);
  const [decisions, options] = await Promise.all([readDecisions(me.service.id), readDecisionOptions(me)]);
  const replaced = new Set(decisions.filter((d) => d.saved && d.replaces).map((d) => d.replaces));

  const rows: DecisionRow[] = decisions.map((d) => {
    const standing = standingOfDecision(d, replaced.has(d.id), options.today);
    return {
      id: d.id,
      number: d.number ?? "",
      title: d.title,
      why: d.why,
      topic: d.topic,
      how: d.how,
      date: d.decidedOn,
      dateText: d.decidedOn ? write(d.decidedOn) : "",
      by: d.decidedByName,
      status:
        standing === "draft"
          ? { label: "To finish", tone: "warn" }
          : standing === "replaced"
            ? { label: "Replaced", tone: "neutral" }
            : standing === "review"
              ? { label: "To review", tone: "warn" }
              : { label: "In place", tone: "ok" },
      confidential: d.confidential,
      also: [d.evidence, d.aboutName, d.emailedTo, ...d.people.map((p) => p.name), ...d.files.map((f) => f.name)].join(" "),
      draft: d.saved ? null : draftInput(d),
    };
  });

  return (
    <>
      <MeetingsHeader subtitle="What was decided, why, and by whom" />
      <DecisionList rows={rows} options={options} />
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <DecisionsPage />
    </Suspense>
  );
}
