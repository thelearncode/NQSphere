"use client";

import Link from "next/link";
import { useState } from "react";
import { CalendarClock, CalendarPlus, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Fold, FoldBody, FoldToggle, useFold } from "@/components/app-shell/fold";
import { Input } from "@/components/ui/input";
import { Pill } from "@/components/app-shell/page-parts";
import { Field, FormError } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { NoteThread } from "@/components/growth/goals-section";
import {
  ActionNotes,
  ActionStatePill,
  ActionUpdateForm,
  canUpdateAction,
  isOpenAction,
} from "@/components/growth/action-update";
import { formatDate, type DateFormat } from "@/lib/date-format";
import {
  cancelCheckIn,
  logCheckIn,
  markCheckInHeld,
  rescheduleCheckIn,
  scheduleCheckIn,
  type CheckInWhen,
} from "@/lib/growth/checkin-actions";
import { checkInStatus, type CheckIn } from "@/lib/growth/checkins";
import type { PlanView } from "@/lib/growth/types";

// Section 4 of the plan: Check-ins (docs/base-growth-plan.md, point 4; step 2). The coordinator plans each one in Calendar
// (the educator is invited) and marks it as held; then both write its notes. The service fixes how often (months).

type Dates = { dateFormat: DateFormat; timeZone: string };

const hhmm = (c: CheckIn) => (c.startTime && c.endTime ? `${c.startTime} – ${c.endTime}` : "All day");

export function CheckInsSection({
  plan,
  checkIns,
  months,
  today,
  canCalendar,
  dateFormat,
  timeZone,
}: {
  plan: PlanView;
  checkIns: CheckIn[];
  months: number;
  today: string;
  canCalendar: boolean;
} & Dates) {
  const dates = { dateFormat, timeZone };
  const status = checkInStatus({
    months,
    agreedOn: plan.agreedOn,
    checkIns,
    today,
  });
  const coordinator = !plan.mine && plan.canEdit;
  const on = (d: string | null) => (d ? formatDate(d, dateFormat, timeZone) : "");
  const every = months === 1 ? "every month" : `every ${months} months`;
  const message: Record<typeof status.state, { tone: "neutral" | "ok" | "warn" | "bad" | "accent"; text: string }> = {
    not_agreed: {
      tone: "neutral",
      text: `Check-ins start once the plan is agreed (${every}).`,
    },
    scheduled: { tone: "accent", text: `Next check-in: ${on(status.dueOn)}.` },
    confirm: {
      tone: "warn",
      text: `The check-in of ${on(status.dueOn)} has passed. Mark it as held if it happened.`,
    },
    ok: {
      tone: "ok",
      text: `Up to date. The next one is due on ${on(status.dueOn)} (${every}).`,
    },
    soon: {
      tone: "warn",
      text: `The next check-in is due on ${on(status.dueOn)} (${every}).`,
    },
    late: {
      tone: "bad",
      text: `The check-in was due on ${on(status.dueOn)} (${every}).`,
    },
  };
  const m = message[status.state];
  const shown = [...checkIns].reverse();

  return (
    <div className="space-y-4">
      <p className="flex flex-wrap items-center gap-2 text-sm">
        <Pill tone={m.tone}>
          {m.tone === "ok"
            ? "Up to date"
            : m.tone === "bad"
              ? "Late"
              : m.tone === "warn"
                ? "Check"
                : m.tone === "accent"
                  ? "Planned"
                  : "Not yet"}
        </Pill>
        <span>{m.text}</span>
      </p>

      {shown.length === 0 && <p className="text-sm text-nq-ink3">No check-ins yet.</p>}
      {shown.map((c, i) => (
        <CheckInCard
          key={c.id}
          checkIn={c}
          defaultOpen={i === 0}
          plan={plan}
          today={today}
          coordinator={coordinator}
          {...dates}
        />
      ))}

      {coordinator && (
        <div className="flex flex-wrap items-start gap-3">
          <PlanOne planId={plan.id} canCalendar={canCalendar} />
          <LogOne planId={plan.id} today={today} />
        </div>
      )}
      {plan.mine && !coordinator && checkIns.length > 0 && (
        <p className="text-[13px] text-nq-ink3">Accept or decline the invitation of a check-in in Calendar.</p>
      )}
    </div>
  );
}

function CheckInCard({
  checkIn: c,
  defaultOpen,
  plan,
  today,
  coordinator,
  dateFormat,
  timeZone,
}: {
  checkIn: CheckIn;
  /** A held check-in folds (Irene, 07/12/2026: "cada check-in hecho se debe poder plegar, esto es larguísimo"): the last one starts open, the older ones folded. */
  defaultOpen: boolean;
  plan: PlanView;
  today: string;
  coordinator: boolean;
} & Dates) {
  const [open, setOpen] = useFold(`checkin:${c.id}`, defaultOpen);
  const [moving, setMoving] = useState(false);
  const notes = plan.notes.filter((n) => n.checkInId === c.id).length;
  const { pending, error, run } = useAction();
  const past = c.date <= today;
  const answer =
    c.educatorAnswer === "accepted"
      ? "Accepted by the educator"
      : c.educatorAnswer === "declined"
        ? "Declined by the educator"
        : c.educatorAnswer === "waiting"
          ? "Waiting for the educator's answer"
          : null;
  return (
    <div className="space-y-3 rounded-[14px] border border-nq-line bg-white px-5 py-4">
      <div className="flex flex-wrap items-center gap-2">
        {c.held ? (
          <FoldToggle open={open} onToggle={() => setOpen(!open)} className="font-medium">
            {formatDate(c.date, dateFormat, timeZone)}
          </FoldToggle>
        ) : (
          <p className="font-medium">{formatDate(c.date, dateFormat, timeZone)}</p>
        )}
        {c.appointmentId && <span className="text-[13px] text-nq-ink2">{hhmm(c)}</span>}
        {c.place && <span className="text-[13px] text-nq-ink2">· {c.place}</span>}
        {c.held && !open && (
          <span className="text-[13px] text-nq-ink3">
            · {notes} {notes === 1 ? "note" : "notes"}
          </span>
        )}
        <span className="flex-1" />
        {c.held ? (
          <Pill tone="ok">Held</Pill>
        ) : past ? (
          <Pill tone="warn">Was it held?</Pill>
        ) : (
          <Pill tone="accent">Planned</Pill>
        )}
      </div>
      {!c.held && answer && <p className="text-[13px] text-nq-ink2">{answer}.</p>}
      {!c.held && coordinator && (
        <div className="flex flex-wrap gap-2">
          {past && (
            <Button type="button" size="sm" disabled={pending} onClick={() => run(() => markCheckInHeld(c.id))}>
              <Check className="size-4" strokeWidth={1.75} /> Mark as held
            </Button>
          )}
          {c.mine && !moving && (
            <Button type="button" size="sm" variant="outline" disabled={pending} onClick={() => setMoving(true)}>
              <CalendarClock className="size-4" strokeWidth={1.75} /> Change date
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={pending}
            onClick={() => run(() => cancelCheckIn(c.id))}
          >
            <X className="size-4" strokeWidth={1.75} /> Cancel it
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link href={`/calendar?date=${c.date}`}>Open in Calendar</Link>
          </Button>
        </div>
      )}
      {!c.held && coordinator && !c.mine && c.organiser && (
        <p className="text-xs text-nq-ink3">Only {c.organiser}, who planned it, can change its day.</p>
      )}
      {!c.held && coordinator && c.mine && moving && <MoveOne checkIn={c} onClose={() => setMoving(false)} />}
      <FormError message={error} />
      {c.held && (
        <FoldBody open={open} className="space-y-3">
          <OpenActions checkIn={c} plan={plan} dateFormat={dateFormat} timeZone={timeZone} />
          <div>
            <p className="mb-2 text-[13px] font-medium text-nq-ink2">What you talked about and agreed</p>
            <NoteThread
              planId={plan.id}
              goalId={null}
              checkInId={c.id}
              notes={plan.notes.filter((n) => n.checkInId === c.id && n.actionId === null)}
              canWrite={plan.canEdit}
              evidence={{ serviceId: plan.serviceId, links: plan.fileLinks }}
              dateFormat={dateFormat}
              timeZone={timeZone}
            />
          </div>
        </FoldBody>
      )}
    </div>
  );
}

/**
 * The actions updated in this check-in, and a fold to update the other open ones (docs/base-growth-plan.md, "Seguimiento de
 * acciones", Irene, 06/12/2026, option C; 07/12/2026: the list of all the open actions in every check-in was too long). What is
 * written here is written on the action, so the goal shows it too.
 */
function OpenActions({
  checkIn,
  plan,
  dateFormat,
  timeZone,
}: {
  checkIn: CheckIn;
  plan: PlanView;
} & Dates) {
  const [editing, setEditing] = useState<string | null>(null);
  const all = plan.goals
    .filter((g) => g.status !== "dropped")
    .flatMap((g) =>
      g.actions.map((a) => ({
        goal: g,
        action: a,
        notes: plan.notes.filter((n) => n.actionId === a.id && n.checkInId === checkIn.id),
      })),
    );
  // Also what was ticked done on the day of the check-in (from the goal, where no note is written).
  const inThis = (r: (typeof all)[number]) =>
    r.notes.length > 0 || (r.action.status === "done" && r.action.doneOn === checkIn.date);
  const updated = all.filter(inThis);
  const others = plan.canEdit ? all.filter((r) => !inThis(r) && isOpenAction(r.action)) : [];
  if (updated.length === 0 && others.length === 0) return null;

  const row = ({ goal, action, notes }: (typeof all)[number]) => (
    <li key={action.id} className="rounded-lg border border-nq-line px-3.5 py-2.5 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className="min-w-0 flex-1">
          {action.title}
          <span className="block text-xs text-nq-ink3">
            {goal.title}
            {action.dueOn && ` · Due ${formatDate(action.dueOn, dateFormat, timeZone)}`}
          </span>
        </span>
        <ActionStatePill status={action.status} />
        {plan.canEdit && canUpdateAction(action) && editing !== action.id && (
          <Button type="button" size="sm" variant="outline" onClick={() => setEditing(action.id)}>
            Update
          </Button>
        )}
      </div>
      <ActionNotes
        notes={notes}
        checkInDates={{}}
        links={plan.fileLinks}
        showTag={false}
        dateFormat={dateFormat}
        timeZone={timeZone}
      />
      {editing === action.id && (
        <ActionUpdateForm
          action={action}
          checkInId={checkIn.id}
          serviceId={plan.serviceId}
          onClose={() => setEditing(null)}
        />
      )}
    </li>
  );

  return (
    <div>
      <p className="mb-2 text-[13px] font-medium text-nq-ink2">Actions updated in this check-in</p>
      {updated.length === 0 ? (
        <p className="text-[13px] text-nq-ink3">None yet.</p>
      ) : (
        <ul className="space-y-2">{updated.map(row)}</ul>
      )}
      {others.length > 0 && (
        <Fold
          small
          title="Update another action"
          summary={`${others.length} open`}
          rememberAs={`checkin:${checkIn.id}:others`}
          className="mt-2"
        >
          <ul className="space-y-2">{others.map(row)}</ul>
        </Fold>
      )}
    </div>
  );
}

const NO_WHEN: CheckInWhen = { date: "", start: "", end: "", place: "" };

/** Day, times and place: the same fields to plan a check-in and to move it. */
function WhenFields({
  id,
  value,
  onChange,
}: {
  /** Start of the ids of the fields: unique on the page. */
  id: string;
  value: CheckInWhen;
  onChange: (next: CheckInWhen) => void;
}) {
  const input = (key: keyof CheckInWhen) => ({
    id: `${id}-${key}`,
    value: value[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => onChange({ ...value, [key]: e.target.value }),
  });
  return (
    <>
      <div className="flex flex-wrap gap-3">
        <Field label="Day" htmlFor={`${id}-date`}>
          <Input type="date" className="w-44 bg-white" {...input("date")} />
        </Field>
        <Field label="From (optional)" htmlFor={`${id}-start`}>
          <Input type="time" className="w-32 bg-white" {...input("start")} />
        </Field>
        <Field label="To" htmlFor={`${id}-end`}>
          <Input type="time" className="w-32 bg-white" {...input("end")} />
        </Field>
      </div>
      <Field label="Place (optional)" htmlFor={`${id}-place`}>
        <Input maxLength={200} {...input("place")} />
      </Field>
    </>
  );
}

/** Another day for a planned check-in, without going to Calendar. */
function MoveOne({ checkIn: c, onClose }: { checkIn: CheckIn; onClose: () => void }) {
  const [when, setWhen] = useState<CheckInWhen>({
    date: c.date,
    start: c.startTime ?? "",
    end: c.endTime ?? "",
    place: c.place,
  });
  const { pending, error, run } = useAction();
  const dayOrTime = when.date !== c.date || when.start !== (c.startTime ?? "") || when.end !== (c.endTime ?? "");
  return (
    <div className="max-w-xl space-y-3 rounded-[14px] border border-dashed border-nq-line2 p-4">
      <WhenFields id={`move-${c.id}`} value={when} onChange={setWhen} />
      {dayOrTime && (
        <p className="text-[13px] text-nq-ink2">The educator will be asked to accept the new day or time.</p>
      )}
      <FormError message={error} />
      <div className="flex gap-2">
        <Button
          type="button"
          disabled={pending || !when.date || (!dayOrTime && when.place === c.place)}
          onClick={() => run(() => rescheduleCheckIn(c.id, when), onClose)}
        >
          {pending ? "Saving..." : "Save the change"}
        </Button>
        <Button type="button" variant="outline" disabled={pending} onClick={onClose}>
          Keep as it is
        </Button>
      </div>
    </div>
  );
}

function PlanOne({ planId, canCalendar }: { planId: string; canCalendar: boolean }) {
  const [open, setOpen] = useState(false);
  const [when, setWhen] = useState<CheckInWhen>(NO_WHEN);
  const { pending, error, run } = useAction();
  if (!open) {
    return (
      <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
        <CalendarPlus className="size-4" strokeWidth={1.75} /> Plan a check-in
      </Button>
    );
  }
  return (
    <div className="w-full max-w-xl space-y-3 rounded-[14px] border border-dashed border-nq-line2 p-4">
      <p className="text-[13px] text-nq-ink2">
        It goes to your Calendar and the educator is invited, with a reminder the day before. You can change the day
        later.
      </p>
      {!canCalendar && (
        <p className="rounded-lg border border-nq-warn/30 bg-nq-warnbg px-3.5 py-2.5 text-[13px]">
          You can&apos;t make appointments in Calendar. Ask your Service Admin, or log the check-in once it has
          happened.
        </p>
      )}
      <WhenFields id="checkin-new" value={when} onChange={setWhen} />
      <FormError message={error} />
      <div className="flex gap-2">
        <Button
          type="button"
          disabled={pending || !canCalendar || !when.date}
          onClick={() =>
            run(
              () => scheduleCheckIn(planId, when),
              () => {
                setOpen(false);
                setWhen(NO_WHEN);
              },
            )
          }
        >
          {pending ? "Planning..." : "Plan check-in"}
        </Button>
        <Button type="button" variant="outline" disabled={pending} onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

function LogOne({ planId, today }: { planId: string; today: string }) {
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState("");
  const { pending, error, run } = useAction();
  if (!open) {
    return (
      <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
        Log one that already happened
      </Button>
    );
  }
  return (
    <div className="space-y-3 rounded-[14px] border border-dashed border-nq-line2 p-4">
      <Field label="Day it was held" htmlFor="checkin-held">
        <Input
          id="checkin-held"
          type="date"
          max={today}
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="w-44 bg-white"
        />
      </Field>
      <FormError message={error} />
      <div className="flex gap-2">
        <Button
          type="button"
          disabled={pending || !date}
          onClick={() =>
            run(
              () => logCheckIn(planId, date),
              () => {
                setOpen(false);
                setDate("");
              },
            )
          }
        >
          {pending ? "Saving..." : "Save check-in"}
        </Button>
        <Button type="button" variant="outline" disabled={pending} onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
