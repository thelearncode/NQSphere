"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/app-shell/modal";
import { Field, FormError, textareaClass } from "@/components/app-shell/form-parts";
import { Input } from "@/components/ui/input";
import { useAction } from "@/components/app-shell/use-action";
import { TaskDoneDialog } from "@/components/educator-log/task-done-dialog";
import { archiveEntry, correctEntry, deleteTask, resolveEntry, setTaskDone } from "@/lib/educator-log/actions";
import type { FollowItem } from "@/lib/educator-log/rows";

type Which = "resolve" | "correct" | "archive" | "remove" | "done" | null;

const link = "text-[13px] text-nq-acc hover:underline";

/**
 * The check and the buttons of one row of Follow-up. Each one opens a small window, so nothing changes by a stray
 * click. The check closes a note, a situation or something to clarify (never deleted; Irene, 20/12/2026): a text is
 * optional, except in To clarify, where the outcome is always written. A to do is closed with its outcome and photos.
 */
export function RowActions({ item, serviceId }: { item: FollowItem; serviceId: string }) {
  const [which, setWhich] = useState<Which>(null);
  const [text, setText] = useState("");
  const [title, setTitle] = useState(item.title);
  const { pending, error, setError, run } = useAction();
  const entryId = item.id.replace(/^(entry|task):/, "");
  const a = item.actions;
  const check = item.check;

  function close() {
    setWhich(null);
    setText("");
    setError(null);
  }

  function submit() {
    if (which === "resolve") run(() => resolveEntry(entryId, text), close);
    else if (which === "correct") run(() => correctEntry({ id: entryId, title, body: text }), close);
    else if (which === "archive") run(() => archiveEntry(entryId, text), close);
    else if (which === "remove") run(() => deleteTask(entryId), close);
  }

  const clarify = check?.kind === "clarify";
  return (
    <span className="flex flex-col items-start gap-1">
      {check && (
        <label className="flex items-center gap-1.5 text-[13px]">
          <input
            type="checkbox"
            checked={check.checked}
            disabled={check.checked}
            // Not ticked until it is saved: the window asks first.
            onChange={() => setWhich("resolve")}
          />
          {check.label}
        </label>
      )}
      {a.done === "done" && (
        <button type="button" className={link} onClick={() => setWhich("done")}>
          Mark done
        </button>
      )}
      {a.done === "reopen" && (
        <button type="button" className={link} disabled={pending} onClick={() => run(() => setTaskDone(entryId, false, [], ""))}>
          Reopen
        </button>
      )}
      {a.correct && (
        <button
          type="button"
          className={link}
          onClick={() => {
            setTitle(item.title);
            setText(item.body);
            setWhich("correct");
          }}
        >
          Correct
        </button>
      )}
      {a.remove && (
        <button type="button" className={link} onClick={() => setWhich("remove")}>
          Delete
        </button>
      )}
      {a.archive && (
        <button type="button" className={link} onClick={() => setWhich("archive")}>
          Archive
        </button>
      )}
      {error && which === null && <span className="max-w-[200px] text-xs text-nq-bad">{error}</span>}

      {item.task && <TaskDoneDialog open={which === "done"} onClose={close} serviceId={serviceId} task={{ id: entryId, title: item.title, ...item.task }} />}

      <Modal
        open={which !== null && which !== "done"}
        onClose={close}
        title={
          which === "resolve"
            ? clarify
              ? "Mark as clarified"
              : "This no longer applies"
            : which === "correct"
              ? "Correct this entry"
              : which === "archive"
                ? "Archive this entry"
                : "Delete this to do"
        }
      >
        <div className="space-y-3.5">
          <p className="text-sm text-nq-ink2">{item.title}</p>
          {which === "resolve" && (
            <Field
              label={clarify ? "Outcome: what did she say?" : "Why does it no longer apply? (optional)"}
              htmlFor="row-text"
              hint={clarify ? undefined : "It is not deleted: it stays in the list as closed."}
            >
              <textarea id="row-text" className={textareaClass} value={text} onChange={(e) => setText(e.target.value)} rows={3} disabled={pending} />
            </Field>
          )}
          {which === "correct" && (
            <>
              <Field label="Text" htmlFor="row-title">
                <Input id="row-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={300} disabled={pending} />
              </Field>
              <Field label="Details" htmlFor="row-text" hint="What it said before stays in its history.">
                <textarea id="row-text" className={textareaClass} value={text} onChange={(e) => setText(e.target.value)} rows={3} disabled={pending} />
              </Field>
            </>
          )}
          {which === "archive" && (
            <Field label="Why?" htmlFor="row-text" hint="It is never deleted: archived, it leaves the list and the reason is kept.">
              <textarea id="row-text" className={textareaClass} value={text} onChange={(e) => setText(e.target.value)} rows={2} disabled={pending} />
            </Field>
          )}
          {which === "remove" && <p className="text-sm">She will no longer see it in her To do.</p>}
          <FormError message={error} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={close} disabled={pending}>
              Cancel
            </Button>
            <Button
              type="button"
              variant={which === "remove" ? "destructive" : "default"}
              onClick={submit}
              disabled={pending || (which === "resolve" && clarify && !text.trim())}
            >
              {pending ? "Saving…" : which === "remove" ? "Delete" : which === "archive" ? "Archive" : "Save"}
            </Button>
          </div>
        </div>
      </Modal>
    </span>
  );
}
