"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell, Check, Clock, FileText, MapPin, StickyNote, Users, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { KINDS, kindName } from "@/components/calendar/kinds";
import { answerAppointment, deleteAppointment } from "@/lib/calendar/actions";
import { REMINDER_TEXT, type Answer, type CalendarEntry } from "@/lib/calendar/types";
import { formatDate, type DateFormat } from "@/lib/date-format";

// The window of an appointment (mockup #event): when, where, who goes, the reminder, the note, and Accept / Decline for
// who is invited or Edit / Delete for who made it.

const ANSWER_TEXT: Record<Answer, string> = { waiting: "waiting", accepted: "accepted", declined: "declined" };

function Row({ icon: Icon, children }: { icon: typeof Clock; children: React.ReactNode }) {
  return (
    <div className="flex gap-2.5 text-[13px]">
      <Icon className="mt-0.5 size-4 shrink-0 text-nq-ink3" strokeWidth={1.75} />
      <span className="min-w-0">{children}</span>
    </div>
  );
}

export function timeText(start: string | null, end: string | null) {
  return start && end ? `${start} – ${end}` : "All day";
}

export function AppointmentWindow({
  entry,
  dateFormat,
  timeZone,
  canCreate,
  onEdit,
  onDone,
}: {
  entry: CalendarEntry;
  dateFormat: DateFormat;
  timeZone: string;
  canCreate: boolean;
  onEdit: () => void;
  onDone: () => void;
}) {
  const a = entry.appointment;
  const { pending, error, run } = useAction();
  const [sure, setSure] = useState(false);
  if (!a) return null;
  const k = KINDS[entry.kind];

  return (
    <div className="space-y-3">
      <p className="text-[13px] text-nq-ink3">
        <span className={cn("mr-1.5 inline-block size-2 rounded-full", k.fill)} />
        {kindName(entry.kind)}
        {a.mine ? "" : ` · from ${a.organiser}`}
      </p>
      <Row icon={Clock}>
        {formatDate(entry.date, dateFormat, timeZone)} · {timeText(a.startTime, a.endTime)}
      </Row>
      {a.place && <Row icon={MapPin}>{a.place}</Row>}
      {(a.guests.length > 0 || !a.mine) && (
        <Row icon={Users}>
          {!a.mine && (
            <span className="block">
              {a.organiser} (organiser) · You, <b className="font-medium">{ANSWER_TEXT[a.myAnswer ?? "waiting"]}</b>
            </span>
          )}
          {a.guests
            .filter((g) => a.mine || g.name)
            .map((g) => (
              <span key={g.id} className="block">
                {g.name}, <span className={cn(g.answer === "declined" && "text-nq-bad")}>{ANSWER_TEXT[g.answer]}</span>
              </span>
            ))}
        </Row>
      )}
      {a.remind !== "none" && <Row icon={Bell}>Reminder {REMINDER_TEXT[a.remind].toLowerCase()}</Row>}
      {a.note && <Row icon={StickyNote}>{a.note}</Row>}

      <FormError message={error} />

      {a.meeting && (a.meeting.manages || a.meeting.shared) && (
        <div className="flex justify-end">
          <Button asChild variant={a.meeting.shared ? "default" : "outline"}>
            <Link
              href={
                a.meeting.manages
                  ? `/governance/meetings-and-decisions/meetings/${a.meeting.id}`
                  : `/calendar/minutes/${a.meeting.id}`
              }
            >
              <FileText />
              {a.meeting.manages ? "Open the meeting" : "Read the minutes"}
            </Link>
          </Button>
        </div>
      )}

      {a.mine && a.meeting ? null : a.mine ? (
        <div className="flex items-center justify-end gap-2 pt-1">
          {sure ? (
            <>
              <span className="mr-auto text-[13px] text-nq-bad">Delete it for everyone?</span>
              <Button type="button" variant="outline" onClick={() => setSure(false)}>
                No
              </Button>
              <Button type="button" variant="destructive" disabled={pending} onClick={() => run(() => deleteAppointment(a.id), onDone)}>
                Yes, delete
              </Button>
            </>
          ) : (
            <>
              <Button type="button" variant="outline" onClick={() => setSure(true)}>
                Delete
              </Button>
              {canCreate && (
                <Button type="button" onClick={onEdit}>
                  Edit
                </Button>
              )}
            </>
          )}
        </div>
      ) : (
        <div className="flex justify-end gap-2 pt-1">
          <Button
            type="button"
            variant="outline"
            disabled={pending || a.myAnswer === "declined"}
            onClick={() => run(() => answerAppointment(a.id, "declined"), onDone)}
          >
            <X /> Decline
          </Button>
          <Button type="button" disabled={pending || a.myAnswer === "accepted"} onClick={() => run(() => answerAppointment(a.id, "accepted"), onDone)}>
            <Check /> Accept
          </Button>
        </div>
      )}
    </div>
  );
}
