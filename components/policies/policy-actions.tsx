"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Archive, History, Pencil, RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/app-shell/modal";
import { Field, FormError, Notice, textareaClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { DataList } from "@/components/list/data-list";
import { PrintPolicyButton } from "@/components/policies/print-policies";
import { AiButton, AiMark } from "@/components/ai/ai-button";
import { deletePolicy, discardDraft, markReviewed, setPolicyArchived } from "@/lib/policies/actions";
import type { Paper } from "@/lib/policies/paper";
import { CHANGE_MAX } from "@/lib/policies/types";

// The buttons of one policy.

export type HistoryRow = {
  id: string;
  what: string;
  date: string;
  dateText: string;
  by: string;
  note: string;
  /** Null for a review without changes. */
  href: string | null;
};

type Ask = "history" | "reviewed" | "archive" | "delete" | "discard" | null;

export function PolicyActions({
  policyId,
  manages,
  archived,
  published,
  hasDraft,
  history,
  suggestedReview,
  paper,
  ai,
}: {
  policyId: string;
  manages: boolean;
  archived: boolean;
  published: boolean;
  hasDraft: boolean;
  history: HistoryRow[];
  suggestedReview: string;
  /** The version on screen as it goes on paper; null for a draft. */
  paper: Paper | null;
  /** The AI review already made of the text as it is, if there is one. */
  ai?: { toLookAt: number; date: string } | null;
}) {
  const router = useRouter();
  const [ask, setAsk] = useState<Ask>(null);
  const [review, setReview] = useState(suggestedReview);
  const [comment, setComment] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const { pending, error, setError, run } = useAction();
  const open = (what: Ask) => {
    setError(null);
    setAsk(what);
  };
  const done = (message: string) => {
    setNotice(message);
    setAsk(null);
  };

  const confirm = {
    archive: {
      title: "Archive this policy",
      text: "Nobody but who manages the policies will see it. You can restore it.",
      label: "Archive",
      act: () => run(() => setPolicyArchived(policyId, true), done),
    },
    delete: {
      title: "Delete this policy",
      text: "The policy, its versions and its notes are deleted. This can't be undone.",
      label: "Delete",
      act: () => run(() => deletePolicy(policyId), () => router.push("/governance/policies")),
    },
    discard: {
      title: "Discard the draft",
      text: published ? "What is written in the draft is lost. The published version stays." : "This policy was never published: it is deleted.",
      label: "Discard",
      act: () => run(() => discardDraft(policyId), published ? done : () => router.push("/governance/policies")),
    },
  };
  const asking = ask === "archive" || ask === "delete" || ask === "discard" ? confirm[ask] : null;

  return (
    <>
      <Notice message={notice} onClose={() => setNotice(null)} />
      <div className="mb-4 flex flex-wrap gap-2">
        {published && (
          <Button size="sm" variant="outline" onClick={() => open("history")}>
            <History />
            History
          </Button>
        )}
        {paper && <PrintPolicyButton paper={paper} />}
        {manages && !archived && published && (
          <Button size="sm" variant="outline" onClick={() => open("reviewed")}>
            Reviewed, no changes
          </Button>
        )}
        {manages && hasDraft && (
          <Button size="sm" variant="outline" onClick={() => open("discard")}>
            Discard the draft
          </Button>
        )}
        {manages && !archived && (
          <Button asChild size="sm">
            <Link href={`/governance/policies/${policyId}/edit`}>
              <Pencil />
              {hasDraft ? "Continue the draft" : "Edit"}
            </Link>
          </Button>
        )}
        {manages && !archived && (
          <AiButton asChild>
            {/* A full load, so the review starts from the text as it is now. */}
            <a href={`/governance/policies/${policyId}/ai`} title={ai ? `Made on ${ai.date}. Opening it again is free.` : undefined}>
              <AiMark />
              {/* So nobody pays for a second one without knowing there is one (Irene, 09/12/2026). */}
              {!ai ? "AI review" : ai.toLookAt ? `AI review pending (${ai.toLookAt})` : `AI review done ${ai.date}`}
            </a>
          </AiButton>
        )}
        {manages && !archived && published && (
          <Button size="sm" variant="ghost" onClick={() => open("archive")}>
            <Archive />
            Archive
          </Button>
        )}
        {manages && archived && (
          <>
            <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => setPolicyArchived(policyId, false), done)}>
              <RotateCcw />
              Restore
            </Button>
            <Button size="sm" variant="ghost" onClick={() => open("delete")}>
              <Trash2 />
              Delete
            </Button>
          </>
        )}
      </div>
      {ask === null && <FormError message={error} />}

      <Modal open={ask === "history"} onClose={() => setAsk(null)} title="History" wide>
        <DataList
          id="policy-history"
          noun={["line", "lines"]}
          empty="Nothing yet."
          columns={[
            { key: "what", label: "What" },
            { key: "date", label: "Date", type: "date" },
            { key: "by", label: "By" },
            { key: "note", label: "Amendments" },
          ]}
          rows={history.map((h) => ({
            id: h.id,
            onClick: h.href
              ? () => {
                  setAsk(null);
                  router.push(h.href!);
                }
              : undefined,
            cells: {
              what: { value: h.what, show: <span className="font-medium">{h.what}</span> },
              date: { value: h.date, show: h.dateText },
              by: { value: h.by },
              note: { value: h.note },
            },
          }))}
        />
      </Modal>

      <Modal open={ask === "reviewed"} onClose={() => setAsk(null)} title="Reviewed, no changes">
        <div className="space-y-3">
          <Field label="Next review" htmlFor="next-review">
            <Input id="next-review" type="date" value={review} onChange={(e) => setReview(e.target.value)} />
          </Field>
          <Field label="Comment (optional)" htmlFor="review-comment">
            <textarea id="review-comment" className={textareaClass} maxLength={CHANGE_MAX} value={comment} onChange={(e) => setComment(e.target.value)} />
          </Field>
          <FormError message={error} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setAsk(null)}>
              Cancel
            </Button>
            <Button disabled={pending} onClick={() => run(() => markReviewed(policyId, review, comment), done)}>
              Save
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={asking !== null} onClose={() => setAsk(null)} title={asking?.title ?? ""}>
        <p className="text-sm">{asking?.text}</p>
        <FormError message={error} />
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setAsk(null)}>
            Cancel
          </Button>
          <Button variant={ask === "delete" ? "destructive" : "default"} disabled={pending} onClick={() => asking?.act()}>
            {asking?.label}
          </Button>
        </div>
      </Modal>
    </>
  );
}
