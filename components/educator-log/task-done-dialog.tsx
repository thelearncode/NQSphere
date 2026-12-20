"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/app-shell/modal";
import { Field, FormError, textareaClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { PhotosField } from "@/components/educator-log/photos-field";
import { setTaskDone } from "@/lib/educator-log/actions";
import type { Evidence } from "@/lib/educator-log/types";
import type { StoredFile } from "@/lib/files/upload";

/**
 * Closing a to do (Irene, 20/12/2026): the same window for the educator and for the coordinator. Something is ALWAYS
 * written (the outcome: what was done), and photos or a file are added; with "Photo required" at least one is needed.
 * The database checks both too (public.el_task_done).
 */
export function TaskDoneDialog({
  open,
  onClose,
  serviceId,
  task,
}: {
  open: boolean;
  onClose: () => void;
  serviceId: string;
  task: { id: string; title: string; evidence: Evidence; setBy: string };
}) {
  const [photos, setPhotos] = useState<StoredFile[]>([]);
  const [outcome, setOutcome] = useState("");
  const { pending, error, setError, run } = useAction();

  function close() {
    setPhotos([]);
    setOutcome("");
    setError(null);
    onClose();
  }

  const noPhoto = task.evidence === "required" && photos.length === 0;
  const noText = outcome.trim() === "";
  return (
    <Modal open={open} onClose={close} title="Mark as done">
      <div className="space-y-3.5">
        <p className="text-sm">
          {task.title}
          <span className="block text-xs text-nq-ink3">Set by {task.setBy}</span>
        </p>
        {task.evidence !== "none" && (
          <p className="rounded-lg bg-nq-warnbg px-3 py-2 text-[13px] text-nq-warn">
            {task.setBy.split(" ")[0]} asked for {task.evidence === "required" ? "a photo as evidence. Add at least one before you mark it done." : "a photo as evidence, if there is one."}
          </p>
        )}
        <Field label="Outcome: what was done?" htmlFor={`done-outcome-${task.id}`}>
          <textarea
            id={`done-outcome-${task.id}`}
            className={textareaClass}
            value={outcome}
            onChange={(e) => setOutcome(e.target.value)}
            rows={3}
            maxLength={1000}
            disabled={pending}
          />
        </Field>
        <div>
          <p className="mb-1.5 text-[13px] text-nq-ink2">{task.evidence === "required" ? "Photo or file (required)" : "Photo or file (optional)"}</p>
          <PhotosField serviceId={serviceId} photos={photos} onChange={setPhotos} onError={setError} />
        </div>
        <FormError message={error} />
        <div className="flex items-center justify-end gap-2">
          {(noText || noPhoto) && (
            <span className="mr-auto text-xs text-nq-ink3">{noText ? "Write the outcome first." : "Add a photo first."}</span>
          )}
          <Button type="button" variant="outline" onClick={close} disabled={pending}>
            Cancel
          </Button>
          <Button type="button" disabled={pending || noText || noPhoto} onClick={() => run(() => setTaskDone(task.id, true, photos, outcome), close)}>
            {pending ? "Saving…" : "Mark as done"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
