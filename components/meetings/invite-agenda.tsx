"use client";

import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Panel, Pill } from "@/components/app-shell/page-parts";
import { FormError } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { AddLine } from "@/components/meetings/meeting-screen";
import { answerAppointment } from "@/lib/calendar/actions";
import { addAgendaPoint, removeAgendaPoint } from "@/lib/meetings/actions";
import type { InviteAgenda } from "@/lib/meetings/read";

// What who was invited sees from their Calendar before the minutes (docs/base-reuniones.md): the agenda as it is now,
// where they add their own points until the minutes start, and their answer. Without the menu (an educator).

export function InviteAgendaBoard({ meetingId, agenda }: { meetingId: string; agenda: InviteAgenda }) {
  const { pending, error, run } = useAction();
  const open = agenda.status === "agenda";
  const appointment = agenda.appointment_id;
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-3">
        <FormError message={error} />
        {agenda.items.map((item, n) => (
          <Panel key={item.id} className="flex gap-3">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-nq-page text-xs text-nq-ink2">{n + 1}</span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{item.title}</p>
              {item.detail && <p className="text-xs text-nq-ink3">{item.detail}</p>}
            </div>
            {open && item.mine && (
              <Button size="sm" variant="ghost" aria-label={`Remove ${item.title}`} disabled={pending} onClick={() => run(() => removeAgendaPoint(item.id))}>
                <X />
              </Button>
            )}
          </Panel>
        ))}
        {open ? (
          <AddLine placeholder="Add a point to this agenda" pending={pending} onAdd={(text, done) => run(() => addAgendaPoint(meetingId, text), done)} />
        ) : (
          <p className="text-[13px] text-nq-ink3">The meeting has started. The minutes show here once they are shared.</p>
        )}
      </div>
      <div className="space-y-4">
        {appointment && agenda.my_answer && (
          <Panel>
            <p className="mb-2 text-sm font-medium">Are you going?</p>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant={agenda.my_answer === "accepted" ? "default" : "outline"}
                disabled={pending}
                aria-pressed={agenda.my_answer === "accepted"}
                onClick={() => run(() => answerAppointment(appointment, "accepted"))}
              >
                <Check /> Going
              </Button>
              <Button
                size="sm"
                variant={agenda.my_answer === "declined" ? "default" : "outline"}
                disabled={pending}
                aria-pressed={agenda.my_answer === "declined"}
                onClick={() => run(() => answerAppointment(appointment, "declined"))}
              >
                <X /> Can’t go
              </Button>
            </div>
          </Panel>
        )}
        <Panel>
          <p className="mb-2 text-sm font-medium">Invited</p>
          {agenda.people.map((p) => (
            <p key={p.id} className="flex items-center justify-between gap-2 py-1 text-[13px]">
              {p.name}
              {p.name === agenda.organiser && <Pill>Organiser</Pill>}
            </p>
          ))}
        </Panel>
      </div>
    </div>
  );
}
