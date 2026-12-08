"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/app-shell/modal";
import { Pill } from "@/components/app-shell/page-parts";
import { FormError, selectClass, textareaClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { cn } from "@/lib/utils";
import { FoldBody, FoldToggle, useFold } from "@/components/app-shell/fold";
import { ActionNotes, ActionStatePill, ActionUpdateForm, canUpdateAction } from "@/components/growth/action-update";
import { goalProgress } from "@/lib/growth/progress";
import { EvidenceList, EvidencePicker, useEvidence } from "@/components/growth/evidence";
import { formatDate, formatDateTime, type DateFormat } from "@/lib/date-format";
import {
  addAction,
  addGoal,
  addNote,
  deleteAction,
  deleteGoal,
  setActionStatus,
  updateGoal,
} from "@/lib/growth/actions";
import {
  GOAL_STATUS_LABEL,
  LIMITS,
  type Goal,
  type GoalAction,
  type GoalStatus,
  type Note,
  type PlanView,
} from "@/lib/growth/types";

// Section 2 of the plan: Goals and actions (docs/base-growth-plan.md, point 1). Sarah writes the goals and the coordinator
// adds notes and suggestions; both see everything. Every note says who and when. What can be done is checked again on the
// server (lib/growth/actions.ts): this screen only helps.

type Dates = { dateFormat: DateFormat; timeZone: string };

export const initials = (name: string) => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return parts.length ? (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() : "?";
};

export function GoalsSection({
  plan,
  dateFormat,
  timeZone,
  fromSelfAssessment,
  checkInDates,
}: {
  plan: PlanView;
  fromSelfAssessment: boolean;
  /** Check-in id -> its day, to tag the updates of the actions. */
  checkInDates: Record<string, string>;
} & Dates) {
  const dates = { dateFormat, timeZone };
  const goals = plan.goals;
  return (
    <div className="space-y-4">
      {goals.length === 0 && (
        <p className="text-sm text-nq-ink3">
          No goals yet.
          {plan.canEdit
            ? fromSelfAssessment
              ? " Add one below, or take an answer or a quality area from the self-assessment."
              : " Add one below."
            : ""}
        </p>
      )}
      {goals.map((g, i) => (
        <GoalCard
          key={g.id}
          goal={g}
          number={i + 1}
          defaultOpen={goals.length === 1}
          plan={plan}
          checkInDates={checkInDates}
          {...dates}
          notes={plan.notes.filter((n) => n.goalId === g.id)}
        />
      ))}
      {plan.canEdit && <AddGoal planId={plan.id} />}
      <div>
        <p className="mb-2 text-[13px] font-medium text-nq-ink2">Notes on the whole plan</p>
        <NoteThread
          planId={plan.id}
          goalId={null}
          notes={plan.notes.filter((n) => n.goalId === null && n.checkInId === null && n.actionId === null)}
          canWrite={plan.canEdit}
          evidence={{ serviceId: plan.serviceId, links: plan.fileLinks }}
          {...dates}
        />
      </div>
    </div>
  );
}

function AddGoal({ planId }: { planId: string }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");
  const { pending, error, run } = useAction();
  if (!open) {
    return (
      <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Plus className="size-4" strokeWidth={1.75} /> Add a goal
      </Button>
    );
  }
  return (
    <div className="space-y-2 rounded-[14px] border border-dashed border-nq-line2 p-4">
      <label htmlFor="new-goal" className="block text-[13px] text-nq-ink2">
        New goal
      </label>
      <Input
        id="new-goal"
        value={title}
        maxLength={LIMITS.title}
        onChange={(e) => setTitle(e.target.value)}
        autoFocus
      />
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="new-goal-due" className="block text-[13px] text-nq-ink2">
            Due (optional)
          </label>
          <Input
            id="new-goal-due"
            type="date"
            value={due}
            onChange={(e) => setDue(e.target.value)}
            className="w-44 bg-white"
          />
        </div>
        <Button
          type="button"
          disabled={pending}
          onClick={() =>
            run(
              () => addGoal(planId, { title, dueOn: due }),
              () => {
                setTitle("");
                setDue("");
                setOpen(false);
              },
            )
          }
        >
          {pending ? "Adding..." : "Add goal"}
        </Button>
        <Button type="button" variant="outline" disabled={pending} onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
      <FormError message={error} />
    </div>
  );
}

function GoalCard({
  goal,
  number,
  defaultOpen,
  plan,
  notes,
  checkInDates,
  dateFormat,
  timeZone,
}: {
  goal: Goal;
  number: number;
  defaultOpen: boolean;
  plan: PlanView;
  notes: Note[];
  checkInDates: Record<string, string>;
} & Dates) {
  // Goals fold (Irene, 06/12/2026: "quizás se puedan plegar"). Open when it is the only one or when the educator has an
  // action suggested by the coordinator to answer; the rest start folded. The body is hidden, not removed, so what is being
  // typed in it is not lost.
  const toAnswer = plan.mine ? goal.actions.filter((a) => a.status === "suggested").length : 0;
  const [open, setOpen] = useFold(`goal:${goal.id}`, defaultOpen || toAnswer > 0);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(goal.title);
  const [due, setDue] = useState(goal.dueOn ?? "");
  const { pending, error, run } = useAction();
  const status = GOAL_STATUS_LABEL[goal.status];
  const [deleting, setDeleting] = useState(false);
  // Something written about it (notes of the goal or updates of its actions): it can't be deleted, only dropped.
  const written = notes.length > 0 || plan.notes.some((n) => goal.actions.some((a) => a.id === n.actionId));
  const progress = goalProgress(goal);

  return (
    // A goal is not a form: the whole block is the goal, with a coloured bar on the left and "Goal N" on top
    // (Irene, 06/12/2026: "los goals se confunden un poco con el propio formulario").
    <div
      className={cn(
        "overflow-hidden rounded-[14px] border border-l-[6px] border-nq-line2 bg-white",
        goal.status === "achieved"
          ? "border-l-nq-ok"
          : goal.status === "dropped"
            ? "border-l-nq-line2"
            : "border-l-nq-acc",
      )}
    >
      <div className={cn("px-5 pt-4", !open && "pb-4")}>
        <FoldToggle
          open={open}
          onToggle={() => setOpen(!open)}
          className="mb-1 w-full text-[11px] font-medium uppercase tracking-wide text-nq-ink3 hover:text-nq-ink2"
        >
          Goal {number}
          <span className="font-normal normal-case tracking-normal">
            {" · "}
            {goal.actions.length} {goal.actions.length === 1 ? "action" : "actions"} · {notes.length}{" "}
            {notes.length === 1 ? "note" : "notes"}
          </span>
          {toAnswer > 0 && (
            <span className="rounded-full bg-nq-warnbg px-2 py-0.5 text-[11px] font-normal normal-case tracking-normal text-nq-warn">
              {toAnswer} to answer
            </span>
          )}
        </FoldToggle>
        <div className="flex flex-wrap items-start gap-2">
          {editing ? (
            <div className="min-w-0 flex-1 space-y-2">
              <Input
                aria-label="Goal"
                value={title}
                maxLength={LIMITS.title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  aria-label="Due date"
                  type="date"
                  value={due}
                  onChange={(e) => setDue(e.target.value)}
                  className="w-44 bg-white"
                />
                <Button
                  type="button"
                  size="sm"
                  disabled={pending}
                  onClick={() =>
                    run(
                      () => updateGoal(goal.id, { title, dueOn: due }),
                      () => setEditing(false),
                    )
                  }
                >
                  Save
                </Button>
                <Button type="button" size="sm" variant="outline" disabled={pending} onClick={() => setEditing(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <div className="min-w-0 flex-1">
              <p className={cn("font-medium", goal.status === "dropped" && "text-nq-ink3 line-through")}>
                {goal.title}
              </p>
              <p className="mt-0.5 text-xs text-nq-ink3">
                {goal.area && <span className="mr-2 rounded bg-nq-page px-1.5 py-0.5">{goal.area}</span>}
                {goal.carried && (
                  <span className="mr-2 rounded bg-nq-accbg px-1.5 py-0.5 text-nq-acc">
                    Carried over from the last plan
                  </span>
                )}
                {goal.dueOn ? `Due ${formatDate(goal.dueOn, dateFormat, timeZone)}` : "No due date"}
                {goal.status === "draft" && plan.canEdit && " · Make it clear and add a first action, then start it."}
              </p>
              {progress.total > 0 && goal.status !== "dropped" && (
                <div className="mt-1.5 flex items-center gap-2 text-xs text-nq-ink3">
                  <div
                    role="progressbar"
                    aria-label="Actions done in this goal"
                    aria-valuenow={progress.percent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="h-1.5 w-32 overflow-hidden rounded-full bg-nq-line"
                  >
                    <div className="h-full rounded-full bg-nq-ok" style={{ width: `${progress.percent}%` }} />
                  </div>
                  {progress.done} of {progress.total} {progress.total === 1 ? "action" : "actions"} done
                </div>
              )}
            </div>
          )}
          {!plan.canEdit && <Pill tone={status.tone}>{status.label}</Pill>}
          {plan.canEdit && !editing && (
            <div className="flex items-center gap-1">
              <select
                aria-label="Goal status"
                value={goal.status}
                disabled={pending}
                onChange={(e) => run(() => updateGoal(goal.id, { status: e.target.value as GoalStatus }))}
                className={cn(selectClass, "h-8 w-36")}
              >
                {(Object.keys(GOAL_STATUS_LABEL) as GoalStatus[]).map((s) => (
                  <option key={s} value={s}>
                    {GOAL_STATUS_LABEL[s].label}
                  </option>
                ))}
              </select>
              <IconButton label="Edit goal" onClick={() => setEditing(true)}>
                <Pencil className="size-4" strokeWidth={1.75} />
              </IconButton>
              <IconButton label="Delete goal" onClick={() => setDeleting(true)}>
                <Trash2 className="size-4" strokeWidth={1.75} />
              </IconButton>
            </div>
          )}
        </div>
        <FormError message={deleting ? null : error} />
        <Modal
          open={deleting}
          onClose={() => setDeleting(false)}
          title={written ? "This goal can't be deleted" : "Delete this goal?"}
        >
          <div className="space-y-4">
            <p className="text-sm text-nq-ink2">
              {written
                ? `"${goal.title}" has notes or updates: they are the record of what was said and done. ${
                    goal.status === "dropped" ? "It is already marked as Dropped." : "Mark it as Dropped instead."
                  }`
                : `"${goal.title}"${
                    goal.actions.length === 0
                      ? " is"
                      : ` and its ${goal.actions.length === 1 ? "action" : `${goal.actions.length} actions`} are`
                  } removed from this plan. This can't be undone.`}
            </p>
            <FormError message={error} />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" disabled={pending} onClick={() => setDeleting(false)}>
                Keep it
              </Button>
              {!written ? (
                <Button
                  type="button"
                  disabled={pending}
                  onClick={() =>
                    run(
                      () => deleteGoal(goal.id),
                      () => setDeleting(false),
                    )
                  }
                >
                  {pending ? "Deleting..." : "Delete"}
                </Button>
              ) : goal.status !== "dropped" ? (
                <Button
                  type="button"
                  disabled={pending}
                  onClick={() =>
                    run(
                      () => updateGoal(goal.id, { status: "dropped" }),
                      () => setDeleting(false),
                    )
                  }
                >
                  Mark as Dropped
                </Button>
              ) : null}
            </div>
          </div>
        </Modal>
      </div>

      <FoldBody open={open} className="px-5 pb-4">
        <div className="mt-3 border-t border-nq-line pt-3">
          <p className="mb-1.5 text-[13px] font-medium text-nq-ink2">Actions</p>
          {goal.actions.length === 0 && <p className="text-[13px] text-nq-ink3">No actions yet.</p>}
          <ul className="space-y-1.5">
            {goal.actions.map((a) => (
              <ActionRow
                key={a.id}
                action={a}
                plan={plan}
                notes={plan.notes.filter((n) => n.actionId === a.id)}
                checkInDates={checkInDates}
                dateFormat={dateFormat}
                timeZone={timeZone}
              />
            ))}
          </ul>
          {plan.canEdit && <AddAction goalId={goal.id} mine={plan.mine} courses={plan.courseChoices} />}
        </div>

        <div className="mt-3 border-t border-nq-line pt-3">
          <p className="mb-1.5 text-[13px] font-medium text-nq-ink2">Notes</p>
          <NoteThread
            planId={plan.id}
            goalId={goal.id}
            notes={notes}
            canWrite={plan.canEdit}
            evidence={{ serviceId: plan.serviceId, links: plan.fileLinks }}
            dateFormat={dateFormat}
            timeZone={timeZone}
          />
        </div>
      </FoldBody>
    </div>
  );
}

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="rounded-md p-1.5 text-nq-ink3 hover:bg-nq-hover hover:text-nq-ink2"
    >
      {children}
    </button>
  );
}

function ActionRow({
  action,
  plan,
  notes,
  checkInDates,
  dateFormat,
  timeZone,
}: {
  action: GoalAction;
  plan: PlanView;
  /** The updates written about this action (in check-ins or between them). */
  notes: Note[];
  checkInDates: Record<string, string>;
} & Dates) {
  const [updating, setUpdating] = useState(false);
  const { pending, error, run } = useAction();
  const done = action.status === "done";
  const suggested = action.status === "suggested";
  const declined = action.status === "declined";
  return (
    <li className="text-sm">
      <div className="flex flex-wrap items-center gap-2">
        {!suggested && !declined ? (
          <input
            type="checkbox"
            aria-label={done ? "Mark as not done" : "Mark as done"}
            checked={done}
            disabled={pending || !plan.canEdit}
            onChange={() => run(() => setActionStatus(action.id, done ? "todo" : "done"))}
            className="size-4 cursor-pointer accent-nq-acc"
          />
        ) : (
          <span className="size-4" />
        )}
        <span className={cn("min-w-0 flex-1", (done || declined) && "text-nq-ink3", declined && "line-through")}>
          {action.title}
        </span>
        {action.dueOn && (
          <span className="text-xs text-nq-ink3">Due {formatDate(action.dueOn, dateFormat, timeZone)}</span>
        )}
        {done && action.doneOn && (
          <span className="text-xs text-nq-ok">Done {formatDate(action.doneOn, dateFormat, timeZone)}</span>
        )}
        {action.suggestedByName && !suggested && (
          <span className="text-xs text-nq-ink3">Suggested by {action.suggestedByName}</span>
        )}
        {suggested && (
          <>
            <Pill tone="accent">Suggested by {action.suggestedByName ?? "your coordinator"}</Pill>
            {plan.mine && plan.canEdit && (
              <>
                <Button
                  type="button"
                  size="sm"
                  disabled={pending}
                  onClick={() => run(() => setActionStatus(action.id, "todo"))}
                >
                  <Check className="size-4" strokeWidth={1.75} /> Add to my plan
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={pending}
                  onClick={() => run(() => setActionStatus(action.id, "declined"))}
                >
                  No thanks
                </Button>
              </>
            )}
          </>
        )}
        {declined && <span className="text-xs text-nq-ink3">Declined</span>}
        {action.status === "stuck" && <ActionStatePill status="stuck" />}
        {plan.canEdit && canUpdateAction(action) && !updating && (
          <button
            type="button"
            onClick={() => setUpdating(true)}
            className="rounded-md px-2 py-0.5 text-xs text-nq-acc hover:bg-nq-hover"
          >
            Update
          </button>
        )}
        {plan.canEdit && (
          <IconButton label="Delete action" onClick={() => run(() => deleteAction(action.id))}>
            <X className="size-4" strokeWidth={1.75} />
          </IconButton>
        )}
      </div>
      <FormError message={error} />
      <div className="pl-6">
        {action.course && (
          <p className="flex flex-wrap items-center gap-x-2 text-xs text-nq-ink3">
            <span>
              Course:{" "}
              {action.course.completedOn
                ? `completed ${formatDate(action.course.completedOn, dateFormat, timeZone)}`
                : action.course.percent > 0
                  ? `${action.course.percent}% done`
                  : "not started"}
            </span>
            {action.course.certificateId && (
              <Link href={`/people/courses/certificate/${action.course.certificateId}`} className="text-nq-acc hover:underline">
                Certificate
              </Link>
            )}
            {plan.mine && action.course.available && !action.course.completedOn && (
              <Link href={`/people/courses/${action.course.id}`} className="text-nq-acc hover:underline">
                Open the course
              </Link>
            )}
          </p>
        )}
        <ActionNotes
          notes={notes}
          checkInDates={checkInDates}
          links={plan.fileLinks}
          dateFormat={dateFormat}
          timeZone={timeZone}
        />
        {updating && (
          <ActionUpdateForm
            action={action}
            checkInId={null}
            serviceId={plan.serviceId}
            onClose={() => setUpdating(false)}
          />
        )}
      </div>
    </li>
  );
}

function AddAction({ goalId, mine, courses }: { goalId: string; mine: boolean; courses: PlanView["courseChoices"] }) {
  const [title, setTitle] = useState("");
  const [courseId, setCourseId] = useState("");
  const [due, setDue] = useState("");
  const { pending, error, run } = useAction();
  return (
    <div className="mt-2 space-y-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          aria-label={mine ? "New action" : "Suggest an action"}
          placeholder={mine ? "Add an action" : "Suggest an action or a course"}
          value={title}
          maxLength={LIMITS.title}
          onChange={(e) => setTitle(e.target.value)}
          className="min-w-[14rem] flex-1 bg-white"
        />
        {courses.length > 0 && (
          <select
            aria-label="Course"
            className={cn(selectClass, "w-44")}
            value={courseId}
            onChange={(e) => {
              // The title follows the course, unless something else was written.
              const before = courses.find((c) => c.value === courseId)?.label ?? "";
              if (!title.trim() || title === before) setTitle(courses.find((c) => c.value === e.target.value)?.label ?? "");
              setCourseId(e.target.value);
            }}
          >
            <option value="">No course</option>
            {courses.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        )}
        <Input
          aria-label="Due date"
          type="date"
          value={due}
          onChange={(e) => setDue(e.target.value)}
          className="w-40 bg-white"
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={pending || !title.trim()}
          onClick={() =>
            run(
              () => addAction(goalId, { title, dueOn: due, courseId: courseId || undefined }),
              () => {
                setCourseId("");
                setTitle("");
                setDue("");
              },
            )
          }
        >
          {mine ? "Add action" : "Suggest"}
        </Button>
      </div>
      <FormError message={error} />
    </div>
  );
}

export function NoteThread({
  planId,
  goalId,
  checkInId = null,
  notes,
  canWrite,
  evidence,
  dateFormat,
  timeZone,
}: {
  planId: string;
  goalId: string | null;
  checkInId?: string | null;
  notes: Note[];
  canWrite: boolean;
  /** Where evidence files go (the service) and the links of the ones already attached. */
  evidence: { serviceId: string; links: Record<string, string> };
} & Dates) {
  const [body, setBody] = useState("");
  const ev = useEvidence(evidence.serviceId);
  const { pending, error, run } = useAction();

  return (
    <div className="space-y-2">
      {notes.length === 0 && <p className="text-[13px] text-nq-ink3">No notes yet.</p>}
      {notes.map((n) => (
        <div key={n.id} className="flex gap-2.5">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-nq-accbg text-[11px] font-medium text-nq-acc">
            {initials(n.authorName)}
          </span>
          <div className="min-w-0 rounded-lg bg-nq-page px-3 py-2 text-sm">
            <p className="text-xs text-nq-ink3">
              <span className="font-medium text-nq-ink2">{n.authorName}</span> ·{" "}
              {formatDateTime(n.createdAt, dateFormat, timeZone)}
            </p>
            <p className="mt-0.5 whitespace-pre-line break-words">{n.body}</p>
            <EvidenceList files={n.files} links={evidence.links} />
          </div>
        </div>
      ))}
      {canWrite && (
        <div className="space-y-1.5">
          <textarea
            aria-label="Write a note"
            placeholder="Write a note"
            value={body}
            maxLength={LIMITS.note}
            onChange={(e) => setBody(e.target.value)}
            className={cn(textareaClass, "min-h-[56px]")}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pending || ev.uploading || !body.trim()}
              onClick={() =>
                run(
                  () => addNote(planId, goalId, body, checkInId, ev.attached),
                  () => {
                    setBody("");
                    ev.reset();
                  },
                )
              }
            >
              Add note
            </Button>
            <EvidencePicker ev={ev} disabled={pending} />
          </div>
          <FormError message={ev.error ?? error} />
        </div>
      )}
    </div>
  );
}
