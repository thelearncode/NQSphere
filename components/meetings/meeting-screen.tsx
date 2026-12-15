"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Gavel, Pencil, Send, Trash2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/app-shell/modal";
import { Panel, Pill } from "@/components/app-shell/page-parts";
import { FormError, Notice, textareaClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { ActionButton } from "@/components/meetings/action-form";
import { DecisionButton, type DecisionOptions } from "@/components/meetings/decision-form";
import { ActionChip, DecisionChip } from "@/components/meetings/minutes-view";
import {
  addItem,
  addLaterNote,
  addTopic,
  deleteMeeting,
  moveItem,
  removeItem,
  removeTopic,
  saveNotes,
  sendInvitation,
  setActionDone,
  setAttendance,
  shareMinutes,
  startMinutes,
} from "@/lib/meetings/actions";
import { actionLine } from "@/lib/meetings/minutes-doc";
import { BASE_PATH, ITEM_MAX, NOTES_MAX, type Attendee, type MinutesDoc } from "@/lib/meetings/types";
import type { Topic } from "@/lib/meetings/read";

// One meeting while it is being prepared and written (docs/base-reuniones.md): the minutes are written on top of the
// agenda, so nothing is copied. Once shared it is read with minutes-view.tsx.

/** What is still open from earlier meetings of the same type, shown under its standard item. */
export type OpenAction = { id: string; text: string };

export function AddLine({ placeholder, onAdd, pending }: { placeholder: string; onAdd: (text: string, done: () => void) => void; pending: boolean }) {
  const [text, setText] = useState("");
  const add = () => text.trim() && onAdd(text, () => setText(""));
  return (
    <div className="flex gap-2">
      <Input
        aria-label={placeholder}
        placeholder={placeholder}
        value={text}
        maxLength={ITEM_MAX}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && add()}
      />
      <Button type="button" variant="outline" disabled={pending || !text.trim()} onClick={add}>
        Add
      </Button>
    </div>
  );
}

function Carried({ actions }: { actions: OpenAction[] }) {
  const { pending, error, run } = useAction();
  if (!actions.length) return <p className="mt-2 text-[13px] text-nq-ink3">Nothing open from earlier meetings.</p>;
  return (
    <div className="mt-2 space-y-1">
      {actions.map((a) => (
        <label key={a.id} className="flex items-start gap-2 text-[13px]">
          <input type="checkbox" className="mt-0.5 size-4" disabled={pending} onChange={() => run(() => setActionDone(a.id, true))} />
          {a.text}
        </label>
      ))}
      <FormError message={error} />
    </div>
  );
}

export function AgendaBoard({
  meetingId,
  items,
  carriedTitle,
  carried,
  invited,
  sent,
  topics,
}: {
  meetingId: string;
  items: MinutesDoc["items"];
  carriedTitle: string;
  carried: OpenAction[];
  invited: { id: string; name: string; answer: string }[];
  /** The invitation has been sent. */
  sent: boolean;
  topics: Topic[];
}) {
  const { pending, error, run } = useAction();
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-3">
        <FormError message={error} />
        {items.map((item, n) => (
          <Panel key={item.id} className="flex gap-3">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-nq-page text-xs text-nq-ink2">{n + 1}</span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{item.title}</p>
              {item.detail && <p className="text-xs text-nq-ink3">{item.detail}</p>}
              {item.title === carriedTitle && <Carried actions={carried} />}
            </div>
            <div className="flex shrink-0 items-start">
              <Button size="sm" variant="ghost" aria-label={`Move ${item.title} up`} disabled={pending || n === 0} onClick={() => run(() => moveItem(item.id, -1))}>
                <ArrowUp />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                aria-label={`Move ${item.title} down`}
                disabled={pending || n === items.length - 1}
                onClick={() => run(() => moveItem(item.id, 1))}
              >
                <ArrowDown />
              </Button>
              <Button size="sm" variant="ghost" aria-label={`Remove ${item.title}`} disabled={pending} onClick={() => run(() => removeItem(item.id))}>
                <X />
              </Button>
            </div>
          </Panel>
        ))}
        <AddLine placeholder="Add a topic to this agenda" pending={pending} onAdd={(text, done) => run(() => addItem(meetingId, text, null), done)} />
      </div>
      <div className="space-y-4">
        <Panel>
          <p className="mb-2 text-sm font-medium">Invited</p>
          {invited.length === 0 && <p className="text-[13px] text-nq-ink3">Nobody yet: use “Edit details”.</p>}
          {!sent && <p className="mb-1 text-xs text-nq-warn">Not sent yet: they don’t see it until you send the invitation.</p>}
          {invited.map((p) => (
            <p key={p.id} className="flex items-center justify-between gap-2 py-1 text-[13px]">
              {p.name}
              {(sent || p.answer === "organiser") && (
                <Pill tone={p.answer === "accepted" ? "ok" : p.answer === "declined" ? "bad" : "neutral"}>
                  {p.answer === "accepted" ? "Going" : p.answer === "declined" ? "Can’t go" : p.answer === "organiser" ? "Organiser" : "No answer"}
                </Pill>
              )}
            </p>
          ))}
        </Panel>
        <Panel>
          <p className="mb-2 text-sm font-medium">Topics waiting for a meeting</p>
          {topics.map((t) => (
            <div key={t.id} className="flex items-center justify-between gap-2 py-1 text-[13px]">
              <span className="min-w-0 flex-1">{t.title}</span>
              <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => addItem(meetingId, t.title, t.id))}>
                Add
              </Button>
              <Button size="sm" variant="ghost" aria-label={`Forget ${t.title}`} disabled={pending} onClick={() => run(() => removeTopic(t.id))}>
                <Trash2 />
              </Button>
            </div>
          ))}
          <div className="mt-2">
            <AddLine placeholder="Something for later…" pending={pending} onAdd={(text, done) => run(() => addTopic(text), done)} />
          </div>
        </Panel>
      </div>
    </div>
  );
}

function Notes({ itemId, initial }: { itemId: string; initial: string }) {
  const [text, setText] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const { pending, error, run } = useAction();
  return (
    <>
      <textarea
        aria-label="Notes"
        className={cn(textareaClass, "mt-2")}
        placeholder="Notes"
        value={text}
        maxLength={NOTES_MAX}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => {
          if (text !== saved) run(() => saveNotes(itemId, text), () => setSaved(text));
        }}
      />
      <p className="h-4 text-right text-xs text-nq-ink3">{pending ? "Saving…" : text !== saved ? "Not saved yet" : text ? "Saved" : ""}</p>
      <FormError message={error} />
    </>
  );
}

export function MinutesBoard({
  meetingId,
  heldOn,
  confidential,
  items,
  carriedTitle,
  carried,
  people,
  options,
}: {
  meetingId: string;
  heldOn: string;
  confidential: boolean;
  items: MinutesDoc["items"];
  carriedTitle: string;
  carried: OpenAction[];
  people: Attendee[];
  options: DecisionOptions;
}) {
  const { pending, error, run } = useAction();
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-3">
        <FormError message={error} />
        {items.map((item, n) => (
          <Panel key={item.id}>
            <p className="text-sm font-medium">
              {n + 1}. {item.title}
            </p>
            {item.detail && <p className="text-xs text-nq-ink3">{item.detail}</p>}
            {item.title === carriedTitle && <Carried actions={carried} />}
            <Notes itemId={item.id} initial={item.notes} />
            <div className="space-y-2">
              {item.decisions.map((d) => (
                <DecisionChip key={d.id} title={d.title} why={d.why} />
              ))}
              {item.actions.map((a) => (
                <ActionChip key={a.id} text={actionLine(a)} />
              ))}
            </div>
            <div className="mt-2.5 flex gap-2">
              <DecisionButton
                options={options}
                label="Decision"
                title={`Decision: ${item.title}`}
                variant="outline"
                icon={<Gavel />}
                fromMinutes
                initial={{ how: "meeting", meetingId, itemId: item.id, decidedOn: heldOn, confidential }}
              />
              <ActionButton team={options.team} meetingId={meetingId} itemId={item.id} />
            </div>
          </Panel>
        ))}
        <AddLine placeholder="Add a topic that came up" pending={pending} onAdd={(text, done) => run(() => addItem(meetingId, text, null), done)} />
      </div>
      <div className="space-y-4">
        <Panel>
          <p className="mb-2 text-sm font-medium">Who came</p>
          {people.map((p) => (
            <div key={p.id} className="flex items-center justify-between gap-2 py-1 text-[13px]">
              <span>{p.name}</span>
              <span className="flex gap-1">
                {(["present", "apologies"] as const).map((a) => (
                  <button
                    key={a}
                    type="button"
                    aria-pressed={p.attendance === a}
                    disabled={pending}
                    onClick={() => run(() => setAttendance(meetingId, p.id, p.attendance === a ? null : a))}
                    className={cn(
                      "rounded-full px-2 py-0.5 text-xs",
                      p.attendance !== a ? "bg-nq-page text-nq-ink3" : a === "present" ? "bg-nq-okbg text-nq-ok" : "bg-nq-warnbg text-nq-warn",
                    )}
                  >
                    {a === "present" ? "Present" : "Apologies"}
                  </button>
                ))}
              </span>
            </div>
          ))}
        </Panel>
        <Panel>
          <p className="mb-1 text-sm font-medium">When you close</p>
          <p className="text-[13px] text-nq-ink3">
            Who was invited can read the minutes from their Calendar. The minutes are locked: a later change is added underneath with its date.
            Write them without names of children or families.
          </p>
        </Panel>
      </div>
    </div>
  );
}

/** The buttons of a meeting, by where it is: agenda, minutes or shared. */
export function MeetingButtons({
  meetingId,
  status,
  sent,
  canDelete,
}: {
  meetingId: string;
  status: "agenda" | "minutes" | "shared";
  sent: boolean;
  canDelete: boolean;
}) {
  const router = useRouter();
  const [ask, setAsk] = useState<"share" | "delete" | "note" | null>(null);
  const [note, setNote] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const { pending, error, run } = useAction();
  const done = (message: string) => {
    setAsk(null);
    setNotice(message);
  };
  return (
    <>
      {status === "agenda" && (
        <>
          <Button size="sm" variant={sent ? "outline" : "default"} disabled={pending} onClick={() => run(() => sendInvitation(meetingId), setNotice)}>
            <Send />
            {sent ? "Send again" : "Send invitation"}
          </Button>
          <Button size="sm" variant={sent ? "default" : "outline"} disabled={pending} onClick={() => run(() => startMinutes(meetingId), setNotice)}>
            <Pencil />
            Start the minutes
          </Button>
        </>
      )}
      {status === "minutes" && (
        <Button size="sm" onClick={() => setAsk("share")}>
          <Send />
          Close and share
        </Button>
      )}
      {status === "shared" && (
        <Button size="sm" variant="outline" onClick={() => setAsk("note")}>
          Add a later note
        </Button>
      )}
      {canDelete && (
        <Button size="sm" variant="ghost" onClick={() => setAsk("delete")}>
          <Trash2 />
          Delete
        </Button>
      )}
      <div className="w-full">
        <Notice message={notice} onClose={() => setNotice(null)} />
        {ask === null && <FormError message={error} />}
      </div>

      <Modal open={ask === "share"} onClose={() => setAsk(null)} title="Close and share">
        <p className="text-sm">The minutes are locked and who was invited can read them from their Calendar.</p>
        <FormError message={error} />
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setAsk(null)}>
            Cancel
          </Button>
          <Button disabled={pending} onClick={() => run(() => shareMinutes(meetingId), done)}>
            Close and share
          </Button>
        </div>
      </Modal>
      <Modal open={ask === "delete"} onClose={() => setAsk(null)} title="Delete this meeting">
        <p className="text-sm">The meeting and its agenda are deleted, also from the Calendar of who was invited.</p>
        <FormError message={error} />
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setAsk(null)}>
            Cancel
          </Button>
          <Button variant="destructive" disabled={pending} onClick={() => run(() => deleteMeeting(meetingId), () => router.push(`${BASE_PATH}/meetings`))}>
            Delete
          </Button>
        </div>
      </Modal>
      <Modal open={ask === "note"} onClose={() => setAsk(null)} title="Add a later note">
        <textarea aria-label="Note" className={textareaClass} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} />
        <FormError message={error} />
        <div className="mt-4 flex justify-end">
          <Button
            disabled={pending}
            onClick={() =>
              run(
                () => addLaterNote(meetingId, note),
                (message) => {
                  setNote("");
                  done(message);
                },
              )
            }
          >
            Add
          </Button>
        </div>
      </Modal>
    </>
  );
}
