"use client";

import { useState } from "react";
import { Pencil, Replace } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/app-shell/modal";
import { Field, FormError, Notice, selectClass, textareaClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { DecisionButton, type DecisionOptions } from "@/components/meetings/decision-form";
import { FilesField } from "@/components/meetings/files-field";
import { PrintButton, type PaperDoc } from "@/components/meetings/print";
import { correctDecision, reviewDecision } from "@/lib/meetings/actions";
import { EVIDENCE_MAX, TITLE_MAX, TOPICS, WHY_MAX } from "@/lib/meetings/types";
import type { StoredFile } from "@/lib/files/upload";

// The buttons of one decision. It is never rewritten: a typo is corrected (what it said stays in the history) and a
// change of mind is a new decision that replaces it.

type Current = { title: string; why: string; topic: string; evidence: string; files: StoredFile[] };

function CorrectForm({ id, serviceId, current, onDone }: { id: string; serviceId: string; current: Current; onDone: (m: string) => void }) {
  const [d, setD] = useState(current);
  const { pending, error, setError, run } = useAction();
  return (
    <div className="space-y-3">
      <p className="text-[13px] text-nq-ink3">
        For a typo or a missing detail. If what you decided has changed, use “Replace with a new decision”.
      </p>
      <Field label="What was decided" htmlFor="cor-title">
        <Input id="cor-title" value={d.title} maxLength={TITLE_MAX} onChange={(e) => setD({ ...d, title: e.target.value })} />
      </Field>
      <Field label="Why" htmlFor="cor-why">
        <textarea id="cor-why" className={textareaClass} value={d.why} maxLength={WHY_MAX} onChange={(e) => setD({ ...d, why: e.target.value })} />
      </Field>
      <Field label="Topic" htmlFor="cor-topic">
        <select id="cor-topic" className={selectClass} value={d.topic} onChange={(e) => setD({ ...d, topic: e.target.value })}>
          {TOPICS.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </Field>
      <Field label="Notes or email" htmlFor="cor-evidence">
        <textarea
          id="cor-evidence"
          className={textareaClass}
          value={d.evidence}
          maxLength={EVIDENCE_MAX}
          onChange={(e) => setD({ ...d, evidence: e.target.value })}
        />
        <FilesField serviceId={serviceId} files={d.files} onChange={(files) => setD((x) => ({ ...x, files }))} onError={setError} />
      </Field>
      <FormError message={error} />
      <div className="flex justify-end">
        <Button disabled={pending} onClick={() => run(() => correctDecision({ id, ...d }), onDone)}>
          Save the correction
        </Button>
      </div>
    </div>
  );
}

function ReviewForm({ id, onDone }: { id: string; onDone: (m: string) => void }) {
  const [next, setNext] = useState("");
  const { pending, error, run } = useAction();
  return (
    <div className="space-y-3">
      <p className="text-sm">It still stands. If it should change, close this and replace it with a new decision.</p>
      <Field label="Look at it again on (optional)" htmlFor="rev-next">
        <Input id="rev-next" type="date" value={next} onChange={(e) => setNext(e.target.value)} />
      </Field>
      <FormError message={error} />
      <div className="flex justify-end">
        <Button disabled={pending} onClick={() => run(() => reviewDecision(id, next), onDone)}>
          Mark as reviewed
        </Button>
      </div>
    </div>
  );
}

export function DecisionActions({
  id,
  options,
  current,
  paper,
  replaced,
  hasReview,
}: {
  id: string;
  options: DecisionOptions;
  current: Current & { aboutId: string; policyId: string; confidential: boolean };
  paper: PaperDoc;
  replaced: boolean;
  hasReview: boolean;
}) {
  const [open, setOpen] = useState<"correct" | "review" | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const done = (message: string) => {
    setOpen(null);
    setNotice(message);
  };
  return (
    <>
      <Notice message={notice} onClose={() => setNotice(null)} />
      <div className="mb-4 flex flex-wrap gap-2">
        <PrintButton doc={paper} />
        <Button size="sm" variant="outline" onClick={() => setOpen("correct")}>
          <Pencil />
          Correct a mistake
        </Button>
        {hasReview && !replaced && (
          <Button size="sm" variant="outline" onClick={() => setOpen("review")}>
            Reviewed, it stays
          </Button>
        )}
        {!replaced && (
          <DecisionButton
            options={options}
            label="Replace with a new decision"
            title="The new decision that replaces this one"
            variant="outline"
            icon={<Replace />}
            initial={{
              replaces: id,
              topic: current.topic,
              aboutId: current.aboutId,
              policyId: current.policyId,
              confidential: current.confidential,
            }}
            onSaved={setNotice}
          />
        )}
      </div>
      <Modal open={open === "correct"} onClose={() => setOpen(null)} title="Correct a mistake" reading>
        <CorrectForm id={id} serviceId={options.serviceId} current={current} onDone={done} />
      </Modal>
      <Modal open={open === "review"} onClose={() => setOpen(null)} title="Reviewed, it stays">
        <ReviewForm id={id} onDone={done} />
      </Modal>
    </>
  );
}
