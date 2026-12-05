"use client";

import { useState } from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import { DataList, type ListCell } from "@/components/list/data-list";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/app-shell/modal";
import { Pill } from "@/components/app-shell/page-parts";
import { Field, FormError, Notice, textareaClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { MENU_ICONS, type MenuIconName } from "@/components/app-shell/icons";
import { STATUS_LABEL, type ApprovalDecision, type ApprovalStatus } from "@/lib/approvals/kinds";
import { decideApproval } from "./actions";

export type ApprovalRow = {
  id: string;
  kindLabel: string;
  icon: MenuIconName;
  /** Where the record opens; null if its module is not known. */
  href: string | null;
  /** Review opens the record's own screen, where it is decided (lib/approvals/kinds.ts, decidesOnRecord). */
  reviewOnRecord: boolean;
  title: string;
  detail: string | null;
  requestedBy: string;
  requestedAt: string;
  /** YYYY-MM-DD in the person's time zone: what the date columns sort and filter by. */
  requestedDay: string;
  status: ApprovalStatus;
  decidedBy: string | null;
  decidedAt: string | null;
  decidedDay: string | null;
  comment: string | null;
};

function What({ row, withKind }: { row: ApprovalRow; withKind?: boolean }) {
  const Icon = MENU_ICONS[row.icon];
  return (
    <div className="min-w-0">
      {withKind && (
        <span className="inline-flex items-center gap-1 text-[11px] text-nq-ink3">
          <Icon className="size-[13px]" strokeWidth={1.75} />
          {row.kindLabel}
        </span>
      )}
      <p className="truncate font-medium">{row.title}</p>
      {row.detail && <p className="truncate text-xs text-nq-ink3">{row.detail}</p>}
    </div>
  );
}

function Kind({ row }: { row: ApprovalRow }) {
  const Icon = MENU_ICONS[row.icon];
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-nq-ink2">
      <Icon className="size-4 text-nq-ink3" strokeWidth={1.75} />
      {row.kindLabel}
    </span>
  );
}

const what = (r: ApprovalRow): ListCell => ({ value: r.title, also: r.detail ?? "", show: <What row={r} /> });
const kind = (r: ApprovalRow): ListCell => ({ value: r.kindLabel, show: <Kind row={r} /> });
const from = (r: ApprovalRow): ListCell => ({ value: r.requestedBy, show: <span className="text-nq-ink2">{r.requestedBy}</span> });

export function ApprovalsScreen({
  waiting,
  decided,
  decidedLimit,
}: {
  waiting: ApprovalRow[];
  decided: ApprovalRow[];
  decidedLimit: number;
}) {
  const [tab, setTab] = useState<"waiting" | "decided">("waiting");
  const [open, setOpen] = useState<ApprovalRow | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const tabClass = (on: boolean) =>
    cn(
      "rounded-lg px-3 py-1.5 text-[13px]",
      on ? "bg-nq-accbg font-medium text-nq-acc" : "text-nq-ink2 hover:bg-nq-hover",
    );

  return (
    <div className="max-w-5xl">
      <div className="mb-3 flex gap-1">
        <button type="button" className={tabClass(tab === "waiting")} onClick={() => setTab("waiting")}>
          Waiting for you ({waiting.length})
        </button>
        <button type="button" className={tabClass(tab === "decided")} onClick={() => setTab("decided")}>
          Decided
        </button>
      </div>

      <Notice message={notice} onClose={() => setNotice(null)} />

      {tab === "waiting" ? (
        <DataList
          id="waiting"
          noun={["request", "requests"]}
          empty="Nothing is waiting for your approval."
          columns={[
            { key: "what", label: "What", className: "w-2/5" },
            { key: "kind", label: "Type" },
            { key: "from", label: "From" },
            { key: "sent", label: "Sent", type: "date" },
            { key: "review", label: "", align: "right" },
          ]}
          rows={waiting.map((r) => ({
            id: r.id,
            cells: {
              what: what(r),
              kind: kind(r),
              from: from(r),
              sent: { value: r.requestedDay, also: r.requestedAt, show: <span className="whitespace-nowrap text-nq-ink2">{r.requestedAt}</span> },
              review: {
                show:
                  r.reviewOnRecord && r.href ? (
                    <Button size="sm" variant="outline" asChild>
                      <Link href={r.href}>Review</Link>
                    </Button>
                  ) : (
                    <Button size="sm" variant="outline" onClick={() => setOpen(r)}>
                      Review
                    </Button>
                  ),
              },
            },
          }))}
        />
      ) : (
        <DataList
          id="decided"
          noun={["request", "requests"]}
          empty="Nothing decided yet."
          columns={[
            { key: "what", label: "What", className: "w-2/5" },
            { key: "kind", label: "Type" },
            { key: "from", label: "From" },
            { key: "decision", label: "Decision" },
            { key: "by", label: "By" },
            { key: "on", label: "Decided", type: "date" },
          ]}
          rows={decided.map((r) => ({
            id: r.id,
            onClick: () => setOpen(r),
            cells: {
              what: what(r),
              kind: kind(r),
              from: from(r),
              decision: {
                value: STATUS_LABEL[r.status].label,
                show: <Pill tone={STATUS_LABEL[r.status].tone}>{STATUS_LABEL[r.status].label}</Pill>,
              },
              by: { value: r.decidedBy, show: <span className="text-nq-ink2">{r.decidedBy ?? "—"}</span> },
              on: { value: r.decidedDay, also: r.decidedAt ?? "", show: <span className="whitespace-nowrap text-nq-ink2">{r.decidedAt ?? "—"}</span> },
            },
          }))}
        />
      )}
      {tab === "decided" && decided.length >= decidedLimit && (
        <p className="mt-2.5 text-xs text-nq-ink3">The last {decidedLimit} decisions.</p>
      )}

      <Modal
        open={open !== null}
        onClose={() => setOpen(null)}
        title={open?.status === "waiting" ? "Review request" : "Request"}
      >
        {open && (
          <RequestDetail
            row={open}
            onDone={(message) => {
              setOpen(null);
              setNotice(message);
            }}
          />
        )}
      </Modal>
    </div>
  );
}

/** One request: what was asked and, if it is waiting, the comment and the three decisions. */
function RequestDetail({ row, onDone }: { row: ApprovalRow; onDone: (message: string) => void }) {
  const [comment, setComment] = useState("");
  const { pending, error, run } = useAction();
  const decide = (decision: ApprovalDecision) => run(() => decideApproval(row.id, decision, comment), onDone);

  return (
    <div className="space-y-3.5 text-sm">
      <div>
        <What row={row} withKind />
        {row.href && (
          <Link href={row.href} className="mt-1 inline-flex items-center gap-1 text-[13px] text-nq-acc hover:underline">
            Open <ExternalLink className="size-3.5" strokeWidth={1.75} />
          </Link>
        )}
      </div>
      <p className="text-nq-ink2">
        Sent by {row.requestedBy} · {row.requestedAt}
      </p>

      {row.status === "waiting" ? (
        <>
          <Field label="Comment" htmlFor="approval-comment" hint="Needed to request changes or to reject.">
            <textarea
              id="approval-comment"
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className={textareaClass}
            />
          </Field>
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
        </>
      ) : (
        <div className="space-y-1.5 rounded-lg bg-nq-page px-3.5 py-3">
          <p>
            <Pill tone={STATUS_LABEL[row.status].tone}>{STATUS_LABEL[row.status].label}</Pill>
            <span className="ml-2 text-nq-ink2">
              {row.decidedBy ?? "—"} · {row.decidedAt}
            </span>
          </p>
          {row.comment && <p className="whitespace-pre-wrap">{row.comment}</p>}
        </div>
      )}
    </div>
  );
}
