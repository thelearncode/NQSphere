"use client";

import { useState } from "react";
import { Lightbulb } from "lucide-react";
import { decideSuggestion, suggestChange } from "@/lib/care-plans/actions";
import type { Suggestion } from "@/lib/care-plans/read";
import { Field, FormError, selectClass, textareaClass } from "@/components/app-shell/form-parts";
import { Modal } from "@/components/app-shell/modal";
import { Pill, SectionLabel } from "@/components/app-shell/page-parts";
import { useAction } from "@/components/app-shell/use-action";
import { DataList } from "@/components/list/data-list";
import { Button } from "@/components/ui/button";

// The educator suggests a change in the text of a strategy; the coordinator decides in the same plan: Accept, Change it and
// accept, or Decline with a reason (docs/base-medical-condition.md, point 9; mockup #suggestion). Accepting a change in a
// signed plan opens its next version.

export type SuggestTarget = { fieldKey: string; rowId: string; label: string; current: string };

const TONES = { pending: "warn", accepted: "ok", declined: "neutral" } as const;
const LABELS = { pending: "Waiting", accepted: "Accepted", declined: "Declined" } as const;

export function Suggestions({
  kindKey,
  planId,
  canSuggest,
  canDecide,
  targets,
  suggestions,
  day,
}: {
  kindKey: string;
  planId: string;
  canSuggest: boolean;
  canDecide: boolean;
  targets: SuggestTarget[];
  suggestions: Suggestion[];
  day: (iso: string) => string;
}) {
  const [open, setOpen] = useState(false);
  const [deciding, setDeciding] = useState<Suggestion | null>(null);
  if (!canSuggest && suggestions.length === 0) return null;
  return (
    <div className="mt-6 max-w-4xl">
      <SectionLabel
        label="Suggested changes"
        note={
          canSuggest && targets.length > 0 ? (
            <Button type="button" size="sm" variant="outline" onClick={() => setOpen(true)}>
              <Lightbulb className="size-4" strokeWidth={1.75} /> Suggest a change
            </Button>
          ) : undefined
        }
      />
      <DataList
        id="plan-suggestions"
        noun={["suggestion", "suggestions"]}
        empty="No suggestions."
        columns={[
          { key: "row", label: "Risk" },
          { key: "current", label: "Now" },
          { key: "new", label: "Suggested" },
          { key: "why", label: "Why" },
          { key: "by", label: "By" },
          { key: "state", label: "State" },
          { key: "actions", label: "", align: "right" },
        ]}
        rows={suggestions.map((s) => ({
          id: s.id,
          cells: {
            row: { value: s.rowText },
            current: { value: s.oldText, show: <span className={s.status === "pending" ? "line-through" : ""}>{s.oldText}</span> },
            new: { value: s.newText },
            why: { value: s.reason },
            by: { value: s.byName, also: day(s.createdAt) },
            state: { value: LABELS[s.status], show: <Pill tone={TONES[s.status]}>{LABELS[s.status]}</Pill>, also: s.note ?? "" },
            actions: {
              show:
                canDecide && s.status === "pending" ? (
                  <Button type="button" size="sm" onClick={() => setDeciding(s)}>
                    Decide
                  </Button>
                ) : s.decidedBy ? (
                  <span className="text-xs text-nq-ink3">
                    {s.decidedBy}
                    {s.note ? `: ${s.note}` : ""}
                  </span>
                ) : null,
            },
          },
        }))}
      />
      <Modal open={open} onClose={() => setOpen(false)} title="Suggest a change">
        <SuggestForm kindKey={kindKey} planId={planId} targets={targets} onClose={() => setOpen(false)} />
      </Modal>
      <Modal open={deciding !== null} onClose={() => setDeciding(null)} title="Decide the suggestion" wide>
        {deciding && <DecideForm key={deciding.id} kindKey={kindKey} planId={planId} s={deciding} onClose={() => setDeciding(null)} />}
      </Modal>
    </div>
  );
}

function SuggestForm({ kindKey, planId, targets, onClose }: { kindKey: string; planId: string; targets: SuggestTarget[]; onClose: () => void }) {
  const [pick, setPick] = useState(`${targets[0]?.fieldKey}:${targets[0]?.rowId}`);
  const target = targets.find((t) => `${t.fieldKey}:${t.rowId}` === pick);
  const [text, setText] = useState(targets[0]?.current ?? "");
  const [reason, setReason] = useState("");
  const { pending, error, run } = useAction();
  return (
    <div className="space-y-3">
      <Field label="Which risk" htmlFor="sg-row">
        <select
          id="sg-row"
          className={selectClass}
          value={pick}
          onChange={(e) => {
            setPick(e.target.value);
            setText(targets.find((t) => `${t.fieldKey}:${t.rowId}` === e.target.value)?.current ?? "");
          }}
        >
          {targets.map((t) => (
            <option key={`${t.fieldKey}:${t.rowId}`} value={`${t.fieldKey}:${t.rowId}`}>
              {t.label.slice(0, 90)}
            </option>
          ))}
        </select>
      </Field>
      <Field label="The strategy as you suggest it" htmlFor="sg-text">
        <textarea id="sg-text" className={`${textareaClass} min-h-[120px]`} value={text} maxLength={3000} onChange={(e) => setText(e.target.value)} />
      </Field>
      <Field label="Why" htmlFor="sg-why">
        <textarea id="sg-why" className={textareaClass} value={reason} maxLength={500} onChange={(e) => setReason(e.target.value)} />
      </Field>
      <FormError message={error} />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" disabled={pending} onClick={onClose}>
          Cancel
        </Button>
        <Button
          type="button"
          disabled={pending || !target}
          onClick={() => run(() => suggestChange(kindKey, planId, target!.fieldKey, target!.rowId, text, reason), onClose)}
        >
          Send to the coordinator
        </Button>
      </div>
    </div>
  );
}

function DecideForm({ kindKey, planId, s, onClose }: { kindKey: string; planId: string; s: Suggestion; onClose: () => void }) {
  const [text, setText] = useState(s.newText);
  const [note, setNote] = useState("");
  const { pending, error, run } = useAction();
  return (
    <div className="space-y-3">
      <p className="text-[13px] text-nq-ink2">{s.rowText}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <p className="mb-1 text-xs text-nq-ink3">Now</p>
          <p className="whitespace-pre-line text-sm line-through">{s.oldText}</p>
        </div>
        <div>
          <p className="mb-1 text-xs text-nq-ink3">
            Suggested by {s.byName}: {s.reason}
          </p>
          <textarea className={`${textareaClass} min-h-[120px]`} aria-label="The strategy" value={text} maxLength={3000} onChange={(e) => setText(e.target.value)} />
          <p className="mt-1 text-xs text-nq-ink3">Change the text to accept it with your own words.</p>
        </div>
      </div>
      <Field label="Why you decline it (only to decline)" htmlFor="dc-note">
        <textarea id="dc-note" className={textareaClass} value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} />
      </Field>
      <FormError message={error} />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" disabled={pending} onClick={onClose}>
          Cancel
        </Button>
        <Button type="button" variant="outline" disabled={pending} onClick={() => run(() => decideSuggestion(kindKey, planId, s.id, "decline", "", note), onClose)}>
          Decline
        </Button>
        <Button type="button" disabled={pending} onClick={() => run(() => decideSuggestion(kindKey, planId, s.id, "accept", text, ""), onClose)}>
          {text.trim() !== s.newText ? "Change it and accept" : "Accept"}
        </Button>
      </div>
    </div>
  );
}
