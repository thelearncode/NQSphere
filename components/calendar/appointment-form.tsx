"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FormError, textareaClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { PeoplePicker } from "@/components/chat/people-picker";
import { KINDS, kindName } from "@/components/calendar/kinds";
import { saveAppointment } from "@/lib/calendar/actions";
import { APPOINTMENT_KINDS, NOTE_MAX, PLACE_MAX, REMINDERS, REMINDER_TEXT, TITLE_MAX, type AppointmentInfo, type AppointmentKind, type Reminder } from "@/lib/calendar/types";
import type { ChatPerson } from "@/lib/chat/types";

// New appointment and Edit (mockup #new): what, kind, date and hours or all day, who to invite, where and a reminder.
// The people are the ones she can chat with (docs/base-chat.md): the same rule, so there is nothing new to learn.

const chip = (on: boolean) =>
  cn("rounded-full border px-3 py-[5px] text-[13px]", on ? "border-nq-acc bg-nq-accbg text-nq-acc" : "border-nq-line2 bg-white text-nq-ink2 hover:bg-nq-hover");

export function AppointmentForm({
  edit,
  date,
  people,
  serviceName,
  onDone,
  onCancel,
}: {
  /** The appointment being changed; absent = a new one. */
  edit?: { title: string; date: string; info: AppointmentInfo };
  /** The day chosen on the calendar, for a new one. */
  date: string;
  people: ChatPerson[];
  serviceName: string;
  onDone: () => void;
  onCancel: () => void;
}) {
  const info = edit?.info;
  const [title, setTitle] = useState(edit?.title ?? "");
  const [kind, setKind] = useState<AppointmentKind>(info?.kind ?? "meeting");
  const [day, setDay] = useState(edit?.date ?? date);
  const [allDay, setAllDay] = useState(info ? info.startTime === null : false);
  const [start, setStart] = useState(info?.startTime ?? "09:00");
  const [end, setEnd] = useState(info?.endTime ?? "10:00");
  const [place, setPlace] = useState(info?.place ?? "");
  const [note, setNote] = useState(info?.note ?? "");
  const [remind, setRemind] = useState<Reminder>(info?.remind ?? "day");
  const [guests, setGuests] = useState<string[]>(info?.guests.map((g) => g.id) ?? []);
  const [adding, setAdding] = useState(false);
  const { pending, error, run } = useAction();

  const nameOf = (id: string) => people.find((p) => p.id === id)?.name ?? info?.guests.find((g) => g.id === id)?.name ?? "Someone";
  const toggle = (id: string) => setGuests((g) => (g.includes(id) ? g.filter((x) => x !== id) : [...g, id]));
  // An all day appointment can only be reminded the day before.
  const reminders = REMINDERS.filter((r) => !(allDay && r === "hour"));

  function save() {
    run(
      () =>
        saveAppointment({
          id: info?.id,
          title,
          kind,
          date: day,
          start: allDay ? "" : start,
          end: allDay ? "" : end,
          place,
          note,
          remind: allDay && remind === "hour" ? "day" : remind,
          guests,
        }),
      onDone,
    );
  }

  if (adding) {
    return (
      <div className="space-y-3">
        <PeoplePicker people={people} serviceName={serviceName} multiple picked={new Set(guests)} onPick={(p) => toggle(p.id)} />
        <div className="flex justify-end">
          <Button type="button" onClick={() => setAdding(false)}>
            Done
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      <Field label="What" htmlFor="ap-title">
        <Input id="ap-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={TITLE_MAX} placeholder="For example Growth plan check-in" autoFocus />
      </Field>

      <Field label="Kind" htmlFor="ap-kind">
        <div id="ap-kind" className="flex flex-wrap gap-1.5">
          {APPOINTMENT_KINDS.map((k) => (
            <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={chip(kind === k)}>
              <span className={cn("mr-1.5 inline-block size-2 rounded-full", KINDS[k].fill)} />
              {kindName(k)}
            </button>
          ))}
        </div>
      </Field>

      <div className="grid grid-cols-[1fr_auto] items-end gap-3">
        <Field label="Date" htmlFor="ap-date">
          <Input id="ap-date" type="date" value={day} onChange={(e) => setDay(e.target.value)} />
        </Field>
        <label className="flex items-center gap-2 pb-2 text-[13px] text-nq-ink2">
          <input type="checkbox" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} className="size-4 accent-[#185FA5]" />
          All day
        </label>
      </div>
      {!allDay && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="From" htmlFor="ap-from">
            <Input id="ap-from" type="time" value={start} onChange={(e) => setStart(e.target.value)} />
          </Field>
          <Field label="To" htmlFor="ap-to">
            <Input id="ap-to" type="time" value={end} onChange={(e) => setEnd(e.target.value)} />
          </Field>
        </div>
      )}

      <Field label="Invite" htmlFor="ap-guests" hint={edit && guests.length ? "If you change the day or the hours, they answer again." : undefined}>
        <div id="ap-guests" className="flex flex-wrap gap-1.5">
          {guests.map((id) => (
            <span key={id} className="inline-flex items-center gap-1 rounded-full border border-nq-acc bg-nq-accbg px-3 py-[5px] text-[13px] text-nq-acc">
              {nameOf(id)}
              <button type="button" aria-label={`Remove ${nameOf(id)}`} onClick={() => toggle(id)}>
                <X className="size-3.5" strokeWidth={2} />
              </button>
            </span>
          ))}
          <button type="button" onClick={() => setAdding(true)} className={cn(chip(false), "inline-flex items-center gap-1")}>
            <Plus className="size-3.5" strokeWidth={2} />
            Add a person
          </button>
        </div>
      </Field>

      <Field label="Where" htmlFor="ap-place">
        <Input id="ap-place" value={place} onChange={(e) => setPlace(e.target.value)} maxLength={PLACE_MAX} />
      </Field>
      <Field label="Note" htmlFor="ap-note">
        <textarea id="ap-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={NOTE_MAX} className={textareaClass} />
      </Field>

      <Field label="Remind me" htmlFor="ap-remind" hint="The reminder shows in your To do.">
        <div id="ap-remind" className="flex flex-wrap gap-1.5">
          {reminders.map((r) => (
            <button key={r} type="button" aria-pressed={remind === r} onClick={() => setRemind(r)} className={chip(remind === r)}>
              {REMINDER_TEXT[r]}
            </button>
          ))}
        </div>
      </Field>

      <FormError message={error} />
      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="button" disabled={pending} onClick={save}>
          {guests.length > 0 ? "Save and invite" : "Save"}
        </Button>
      </div>
    </div>
  );
}
