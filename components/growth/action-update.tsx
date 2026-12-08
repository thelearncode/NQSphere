"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Pill } from "@/components/app-shell/page-parts";
import { FormError, textareaClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { cn } from "@/lib/utils";
import { formatDate, formatDateTime, type DateFormat } from "@/lib/date-format";
import { updateAction } from "@/lib/growth/actions";
import { EvidenceList, EvidencePicker, useEvidence } from "@/components/growth/evidence";
import { initials } from "@/lib/time-ago";
import { LIMITS, type ActionStatus, type GoalAction, type Note } from "@/lib/growth/types";

// The update of an open action (docs/base-growth-plan.md, "Seguimiento de acciones en los check-ins y velocímetro"; Irene,
// 06/12/2026, option C): the same small form in a check-in and in the goal. It is written once, on the action, and shows
// in both places, tagged with the check-in it was written in.

type Dates = { dateFormat: DateFormat; timeZone: string };

/** The three states of an open action, with the words of the screens. "Going" is the "to do" of the database. */
const STATES: { status: ActionStatus; label: string }[] = [
  { status: "done", label: "Done" },
  { status: "todo", label: "Going" },
  { status: "stuck", label: "Stuck" },
];

/** Open = not done yet (going or stuck): the ones a check-in goes through. */
export const isOpenAction = (a: GoalAction) => a.status === "todo" || a.status === "stuck";

/** The suggestions not answered and the declined ones can't be updated; a done one can (to take it back). */
export const canUpdateAction = (a: GoalAction) => isOpenAction(a) || a.status === "done";

export function ActionStatePill({ status }: { status: ActionStatus }) {
  if (status === "done") return <Pill tone="ok">Done</Pill>;
  if (status === "stuck") return <Pill tone="warn">Stuck</Pill>;
  if (status === "todo") return <Pill tone="accent">Going</Pill>;
  return null;
}

export function ActionUpdateForm({
  action,
  checkInId,
  serviceId,
  onClose,
}: {
  action: GoalAction;
  /** The service of the plan: where the evidence files go. */
  serviceId: string;
  /** The check-in it is written in; null = written from the goal, between check-ins. */
  checkInId: string | null;
  onClose?: () => void;
}) {
  const [status, setStatus] = useState<ActionStatus>(action.status);
  const [body, setBody] = useState("");
  const ev = useEvidence(serviceId);
  const { pending, error, run } = useAction();
  return (
    <div className="mt-2 space-y-2 rounded-lg bg-nq-page px-3 py-2.5">
      <div role="group" aria-label="Where it stands" className="flex flex-wrap gap-1.5">
        {STATES.map((s) => (
          <button
            key={s.status}
            type="button"
            aria-pressed={status === s.status}
            onClick={() => setStatus(s.status)}
            className={cn(
              "rounded-full border px-3 py-1 text-[13px]",
              status === s.status
                ? "border-nq-acc bg-nq-accbg font-medium text-nq-acc"
                : "border-nq-line2 bg-white text-nq-ink2 hover:bg-nq-hover",
            )}
          >
            {s.label}
          </button>
        ))}
      </div>
      <textarea
        aria-label="What happened?"
        placeholder="What happened?"
        value={body}
        maxLength={LIMITS.note}
        onChange={(e) => setBody(e.target.value)}
        className={cn(textareaClass, "min-h-[56px] bg-white")}
      />
      <div>
        <EvidencePicker ev={ev} disabled={pending} />
      </div>
      <FormError message={ev.error ?? error} />
      <div className="flex gap-2">
        <Button
          type="button"
          size="sm"
          disabled={pending || ev.uploading || (status === action.status && !body.trim() && ev.attached.length === 0)}
          onClick={() =>
            run(
              () => updateAction(action.id, { status, body, checkInId, files: ev.attached }),
              () => {
                setBody("");
                ev.reset();
                onClose?.();
              },
            )
          }
        >
          {pending ? "Saving..." : "Save"}
        </Button>
        {onClose && (
          <Button type="button" size="sm" variant="outline" disabled={pending} onClick={onClose}>
            Cancel
          </Button>
        )}
      </div>
    </div>
  );
}

/** What was written about an action, oldest first, each one tagged with the check-in it was written in (if any). */
export function ActionNotes({
  notes,
  checkInDates,
  links,
  showTag = true,
  dateFormat,
  timeZone,
}: {
  notes: Note[];
  checkInDates: Record<string, string>;
  /** path -> link of the evidence files attached to the notes. */
  links: Record<string, string>;
  showTag?: boolean;
} & Dates) {
  if (notes.length === 0) return null;
  return (
    <ul className="mt-1.5 space-y-1.5">
      {notes.map((n) => (
        <li key={n.id} className="flex gap-2">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-nq-accbg text-[10px] font-medium text-nq-acc">
            {initials(n.authorName)}
          </span>
          <div className="min-w-0 rounded-lg bg-nq-page px-2.5 py-1.5 text-[13px]">
            <p className="text-xs text-nq-ink3">
              <span className="font-medium text-nq-ink2">{n.authorName}</span> ·{" "}
              {formatDateTime(n.createdAt, dateFormat, timeZone)}
              {showTag && (
                <span className="ml-1.5 rounded bg-white px-1.5 py-0.5 text-nq-ink2">
                  {n.checkInId && checkInDates[n.checkInId]
                    ? `Check-in ${formatDate(checkInDates[n.checkInId], dateFormat, timeZone)}`
                    : "Between check-ins"}
                </span>
              )}
            </p>
            <p className="mt-0.5 whitespace-pre-line break-words">{n.body}</p>
            <EvidenceList files={n.files} links={links} />
          </div>
        </li>
      ))}
    </ul>
  );
}
