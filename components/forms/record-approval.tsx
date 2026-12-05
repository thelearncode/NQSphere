"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Pill } from "@/components/app-shell/page-parts";
import { FormError } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import type { ListCell } from "@/components/list/data-list";
import { cn } from "@/lib/utils";
import { formatDate, type DateFormat } from "@/lib/date-format";
import { answerText, isEmpty } from "@/lib/forms/answers";
import { STATUS_LABEL, type ApprovalDecision } from "@/lib/approvals/kinds";
import { decideApproval } from "@/app/(app)/approvals/actions";
import type { ApprovalTexts, ApprovalView } from "@/lib/forms/approval-lines";
import type { Answers, AnswerValue, FieldDef, FileAnswer, FormContent } from "@/lib/forms/types";

// The approval of a record of a list (Digital Devices: docs/base-digital-devices.md, points 3 and 4; Irene, 05/12/2026).
// Any list whose kind has `approval` uses these pieces: the Approval column, the strip above the sheet and the panel
// to decide. Same names as the Approvals inbox: Waiting, Approved, Changes requested, Rejected.

export type { ApprovalView };

type Dates = { dateFormat: DateFormat; timeZone: string };

/** The cell of the Approval column: the status, and under it who and when ("Anna Lee · 12/03/2026", Irene, 05/12/2026:
 *  "en approved necesitaría saber quién lo aprobó y cuándo"); in Waiting, since when. */
export function approvalCell(a: ApprovalView | null, d: Dates): ListCell {
  if (!a?.status) return { value: "Not sent", show: <span className="text-nq-ink3">Not sent</span> };
  const s = STATUS_LABEL[a.status];
  const day = (iso: string | null) => (iso ? formatDate(iso, d.dateFormat, d.timeZone) : "");
  const line =
    a.status === "waiting"
      ? a.sentAt
        ? `Since ${day(a.sentAt)}`
        : ""
      : a.status === "approved"
        ? [a.approvedBy, day(a.approvedAt)].filter(Boolean).join(" · ")
        : [a.decidedBy, day(a.decidedAt)].filter(Boolean).join(" · ");
  return {
    value: s.label,
    also: line,
    text: line ? `${s.label} (${line})` : s.label,
    show: (
      <span className="block">
        <Pill tone={s.tone}>{s.label}</Pill>
        {line && <span className="mt-0.5 block text-xs text-nq-ink3">{line}</span>}
      </span>
    ),
  };
}

type Change = { label: string; before: string; after: string };

/** What changed since the last approval: the questions whose answer is not the same. */
function changes(content: FormContent, before: Answers, after: Answers): Change[] {
  const text = (f: FieldDef, v: AnswerValue | undefined) => {
    if (isEmpty(v)) return "—";
    if (f.type === "files" || f.type === "photos") {
      const n = Array.isArray(v) ? (v as FileAnswer[]).length : 0;
      return n === 1 ? "1 file" : `${n} files`;
    }
    return answerText(f, v) || "—";
  };
  return content.sections
    .flatMap((s) => s.fields)
    .filter((f) => f.type !== "info")
    .filter((f) => JSON.stringify(before[f.key] ?? null) !== JSON.stringify(after[f.key] ?? null))
    .map((f) => ({ label: f.label, before: text(f, before[f.key]), after: text(f, after[f.key]) }));
}

const TONE: Record<NonNullable<ApprovalView["status"]>, string> = {
  waiting: "border-nq-acc/30 bg-nq-accbg text-nq-ink",
  approved: "border-nq-ok/30 bg-nq-okbg text-nq-ink",
  changes_requested: "border-nq-warn/30 bg-nq-warnbg text-nq-ink",
  rejected: "border-nq-bad/30 bg-nq-badbg text-nq-ink",
};

/**
 * The strip above the sheet: where the approval stands, in every view. When the record waits and the person may
 * decide (her coordinator or the Service Admin, not herself), the panel to decide is under it: what changed since the
 * last approval, the conditions of use and the three decisions. The database checks who may (public.decide_approval).
 */
export function ApprovalStrip({
  approval,
  canApprove,
  content,
  answers,
  dateFormat,
  timeZone,
  onDecided,
  texts,
}: {
  approval: ApprovalView | null;
  texts: ApprovalTexts;
  canApprove: boolean;
  content: FormContent;
  answers: Answers;
  onDecided: (message: string) => void;
} & Dates) {
  const [conditions, setConditions] = useState(approval?.conditions ?? "");
  const [comment, setComment] = useState("");
  const { pending, error, run } = useAction();
  if (!approval?.status) return null;
  const day = (iso: string | null) => (iso ? formatDate(iso, dateFormat, timeZone) : "");
  const s = approval.status;

  let text: React.ReactNode;
  if (s === "approved") {
    text = (
      <>
        <b>Approved</b> by {approval.approvedBy ?? "the service"} on {day(approval.approvedAt)}.
        {texts.conditions && approval.conditions && <span className="mt-1 block">Conditions of use: {approval.conditions}</span>}
      </>
    );
  } else if (s === "waiting") {
    text = (
      <>
        <b>Waiting for approval</b> since {day(approval.sentAt)}.{texts.waitingNote ? ` ${texts.waitingNote}` : ""}
        {approval.approvedAt && (
          <span className="mt-1 block text-nq-ink2">
            Approved before by {approval.approvedBy} on {day(approval.approvedAt)}: the change is what waits.
          </span>
        )}
      </>
    );
  } else {
    text = (
      <>
        <b>{STATUS_LABEL[s].label}</b> by {approval.decidedBy ?? "the service"} on {day(approval.decidedAt)}.
        {approval.comment && <span className="mt-1 block">&ldquo;{approval.comment}&rdquo;</span>}
        {s === "changes_requested" && <span className="mt-1 block text-nq-ink2">Fix it with Edit and save: it goes back for approval.</span>}
      </>
    );
  }

  const deciding = s === "waiting" && canApprove && approval.requestId;
  const changed = deciding && approval.approvedAnswers ? changes(content, approval.approvedAnswers, answers) : null;
  const decide = (decision: ApprovalDecision) =>
    run(
      () =>
        decideApproval(
          approval.requestId!,
          decision,
          // Approving: the comment is the conditions of use (they show on the strip and the printed sheet).
          decision === "approved" ? (texts.conditions ? conditions : "") : comment,
        ),
      onDecided,
    );

  return (
    <div className="mb-3 space-y-3">
      <div className={cn("rounded-[12px] border px-4 py-3 text-[13px]", TONE[s])}>{text}</div>
      {deciding && (
        <div className="space-y-3 rounded-[12px] border border-nq-line bg-white px-4 py-3">
          <p className="text-[13px] font-medium">Your decision</p>
          {changed && (
            <div className="text-[13px]">
              <p className="text-nq-ink2">What changed since it was approved</p>
              {changed.length === 0 ? (
                <p className="mt-1 text-nq-ink3">Nothing.</p>
              ) : (
                <ul className="mt-1 space-y-0.5">
                  {changed.map((c) => (
                    <li key={c.label}>
                      {c.label}: <span className="text-nq-ink3 line-through">{c.before}</span> → {c.after}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
          {texts.conditions && (
          <label className="block text-[13px] text-nq-ink2">
            Conditions of use (if you approve)
            <textarea
              value={conditions}
              onChange={(e) => setConditions(e.target.value)}
              rows={2}
              maxLength={2000}
              placeholder="For example: only the service's app; no personal cloud"
              className="mt-1 block w-full rounded-lg border border-nq-line2 px-3 py-2 text-sm text-nq-ink"
            />
          </label>
          )}
          <label className="block text-[13px] text-nq-ink2">
            Comment (to request changes or reject)
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={2}
              maxLength={2000}
              className="mt-1 block w-full rounded-lg border border-nq-line2 px-3 py-2 text-sm text-nq-ink"
            />
          </label>
          <FormError message={error} />
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" disabled={pending} onClick={() => decide("rejected")}>
              Reject
            </Button>
            <Button type="button" variant="outline" disabled={pending} onClick={() => decide("changes_requested")}>
              Request changes
            </Button>
            <Button type="button" disabled={pending} onClick={() => decide("approved")}>
              {pending ? "Saving..." : "Approve"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
