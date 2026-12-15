"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Lock, Plus, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/app-shell/modal";
import { Field, FormError, selectClass, textareaClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { PeoplePicker } from "@/components/meetings/people-picker";
import { saveMeeting, saveStandardItems, type MeetingInput } from "@/lib/meetings/actions";
import { BASE_PATH, MEETING_KINDS, MEETING_TITLE_MAX, PLACE_MAX, type MeetingKind, type TeamPerson } from "@/lib/meetings/types";

// A meeting: it is also an appointment of the Calendar of who is invited (docs/base-reuniones.md).

const EMPTY: MeetingInput = {
  title: "",
  kind: "educators",
  heldOn: "",
  start: "",
  end: "",
  place: "",
  confidential: false,
  guests: [],
};

function MeetingForm({
  team,
  office,
  initial,
  onSaved,
}: {
  team: TeamPerson[];
  office: string;
  initial?: MeetingInput;
  onSaved: (id: string) => void;
}) {
  // A new meeting starts at the office, the usual place (Irene, 10/12/2026).
  const [m, setM] = useState<MeetingInput>(initial ?? { ...EMPTY, place: office.slice(0, PLACE_MAX) });
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const set = (change: Partial<MeetingInput>) => setM((x) => ({ ...x, ...change }));
  const atOffice = office !== "" && m.place === office.slice(0, PLACE_MAX);

  const save = () =>
    start(async () => {
      setError(null);
      const result = await saveMeeting(m);
      if ("error" in result) setError(result.error);
      else onSaved(result.id);
    });

  return (
    <div className="space-y-3">
      <Field label="Name" htmlFor="meet-title">
        <Input
          id="meet-title"
          value={m.title}
          maxLength={MEETING_TITLE_MAX}
          placeholder="December educator meeting"
          onChange={(e) => set({ title: e.target.value })}
        />
      </Field>
      <Field label="Type" htmlFor="meet-kind" hint={initial ? undefined : "The agenda starts with the items of this type."}>
        {/* A new Management meeting starts Confidential (Irene, 10/12/2026): it usually deals with people, complaints
            or money. It can still be unticked; changing an existing meeting never changes it. */}
        <select
          id="meet-kind"
          className={selectClass}
          value={m.kind}
          onChange={(e) =>
            set(initial ? { kind: e.target.value } : { kind: e.target.value, confidential: e.target.value === "management" })
          }
        >
          {Object.entries(MEETING_KINDS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </Field>
      {/* Date alone and the times below, as in the appointment of the Calendar: three columns cut the date's icon. */}
      <Field label="Date" htmlFor="meet-date">
        <Input id="meet-date" type="date" value={m.heldOn} onChange={(e) => set({ heldOn: e.target.value })} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="From" htmlFor="meet-start">
          <Input id="meet-start" type="time" value={m.start} onChange={(e) => set({ start: e.target.value })} />
        </Field>
        <Field label="To" htmlFor="meet-end">
          <Input id="meet-end" type="time" value={m.end} onChange={(e) => set({ end: e.target.value })} />
        </Field>
      </div>
      {/* Most meetings are at the office: one tick writes its address (Irene, 10/12/2026). Hidden while the service has
          no address in its details. */}
      <Field label="Where" htmlFor={atOffice ? "meet-office" : "meet-place"}>
        {office && (
          <label className="mb-1.5 flex items-center gap-1.5 text-[13px]">
            <input
              id="meet-office"
              type="checkbox"
              className="size-4"
              checked={atOffice}
              onChange={(e) => set({ place: e.target.checked ? office : "" })}
            />
            At the office
          </label>
        )}
        {atOffice ? (
          <p className="rounded-md bg-nq-page px-3 py-2 text-[13px] text-nq-ink2">{office}</p>
        ) : (
          <Input id="meet-place" value={m.place} maxLength={PLACE_MAX} onChange={(e) => set({ place: e.target.value })} />
        )}
      </Field>
      <Field label="Invite" htmlFor="meet-guests" hint="They see it in their Calendar once you send the invitation. You are always in.">
        <PeoplePicker id="meet-guests" team={team} value={m.guests} onChange={(guests) => set({ guests })} />
      </Field>
      <label className="flex items-center gap-1.5 text-[13px]">
        <input type="checkbox" className="size-4" checked={m.confidential} onChange={(e) => set({ confidential: e.target.checked })} />
        <Lock className="size-3.5 text-nq-ink3" strokeWidth={1.75} />
        Confidential
      </label>
      <FormError message={error} />
      <div className="flex justify-end">
        <Button disabled={pending} onClick={save}>
          {pending ? "Saving…" : "Save"}
        </Button>
      </div>
    </div>
  );
}

/** New meeting (then it opens its agenda) or, with `initial`, the change of one. */
export function MeetingButton({ team, office, initial }: { team: TeamPerson[]; office: string; initial?: MeetingInput }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="sm" variant={initial ? "outline" : "default"} onClick={() => setOpen(true)}>
        {!initial && <Plus />}
        {initial ? "Edit details" : "New meeting"}
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title={initial ? "Edit the meeting" : "New meeting"}>
        <MeetingForm
          team={team}
          office={office}
          initial={initial}
          onSaved={(id) => {
            setOpen(false);
            if (!initial) router.push(`${BASE_PATH}/meetings/${id}`);
          }}
        />
      </Modal>
    </>
  );
}

function TypesForm({ items, onDone }: { items: Record<MeetingKind, string[]>; onDone: () => void }) {
  const [kind, setKind] = useState<MeetingKind>("educators");
  const [lines, setLines] = useState(items.educators.join("\n"));
  const { pending, error, run } = useAction();
  return (
    <div className="space-y-3">
      <Field label="Type" htmlFor="type-kind">
        <select
          id="type-kind"
          className={selectClass}
          value={kind}
          onChange={(e) => {
            const next = e.target.value as MeetingKind;
            setKind(next);
            setLines(items[next].join("\n"));
          }}
        >
          {Object.entries(MEETING_KINDS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Items every agenda of this type starts with (one per line)" htmlFor="type-items">
        <textarea id="type-items" rows={7} className={textareaClass} value={lines} onChange={(e) => setLines(e.target.value)} />
      </Field>
      <FormError message={error} />
      <div className="flex justify-end">
        <Button disabled={pending} onClick={() => run(() => saveStandardItems(kind, lines.split("\n")), onDone)}>
          Save
        </Button>
      </div>
    </div>
  );
}

export function MeetingTypesButton({ items }: { items: Record<MeetingKind, string[]> }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        <Settings2 />
        Meeting types
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Meeting types">
        <TypesForm items={items} onDone={() => setOpen(false)} />
      </Modal>
    </>
  );
}
