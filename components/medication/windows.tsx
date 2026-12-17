"use client";

import { useState } from "react";
import type { DateFormat } from "@/lib/date-format";
import type { Answers, FormContent } from "@/lib/forms/types";
import {
  askSignature,
  noteHomeDose,
  receiveMedicine,
  recordDose,
  recordVerbal,
  signMedication,
} from "@/lib/medication/actions";
import { OUTCOMES, type Outcome, type Schedule } from "@/lib/medication/model";
import type { Person } from "@/lib/medication/read";
import { Modal } from "@/components/app-shell/modal";
import { Field, FormError } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormSheet } from "@/components/forms/form-sheet";
import { SignatureBox } from "@/components/signature/signature-box";
import { cn } from "@/lib/utils";

// The windows of a medication form (docs/base-medication.md, NQSphere): sign, verbal authorisation, receive the
// medicine, record a dose and the last dose at home. What the service asks on receiving and at each dose is drawn by
// the sheet of the forms engine.

type Done = (message: string) => void;

const selectClass = "h-9 w-full rounded-md border border-input bg-background px-3 text-sm";

function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T | "";
  options: { key: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.key}
          type="button"
          role="radio"
          aria-checked={value === o.key}
          onClick={() => onChange(o.key)}
          className={cn(
            "rounded-full border px-3 py-1.5 text-[13px]",
            value === o.key ? "border-nq-acc bg-nq-accbg font-medium text-nq-acc" : "border-nq-line text-nq-ink2 hover:bg-nq-hover",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Foot({ pending, label, onCancel, onOk }: { pending: boolean; label: string; onCancel: () => void; onOk: () => void }) {
  return (
    <div className="flex justify-end gap-2 pt-2">
      <Button type="button" variant="outline" disabled={pending} onClick={onCancel}>
        Cancel
      </Button>
      <Button type="button" disabled={pending} onClick={onOk}>
        {pending ? "Saving..." : label}
      </Button>
    </div>
  );
}

/** mode "me": the parent with their login. "here": the parent signs on this device. */
export function SignWindow({
  open,
  mode,
  formId,
  signers,
  sentence,
  onClose,
  onDone,
}: {
  open: boolean;
  mode: "me" | "here";
  formId: string;
  signers: Person[];
  /** What is signed, by each possible signer. */
  sentence: Record<string, string>;
  onClose: () => void;
  onDone: Done;
}) {
  return (
    <Modal open={open} onClose={onClose} title={mode === "me" ? "Sign the form" : "The parent signs here now"} reading>
      <SignForm formId={formId} mode={mode} signers={signers} sentence={sentence} onClose={onClose} onDone={onDone} />
    </Modal>
  );
}

function SignForm(props: {
  formId: string;
  mode: "me" | "here";
  signers: Person[];
  sentence: Record<string, string>;
  onClose: () => void;
  onDone: Done;
}) {
  const [contact, setContact] = useState(props.signers[0]?.contactId ?? "");
  const [image, setImage] = useState<string | null>(null);
  const { pending, error, run } = useAction();
  if (props.signers.length === 0) {
    return (
      <p className="text-sm text-nq-ink2">
        Nobody can sign yet: tick &quot;Can authorise medication&quot; for a parent or carer in the child&apos;s file.
      </p>
    );
  }
  return (
    <div className="space-y-3">
      {props.signers.length > 1 && (
        <Field label="Who signs" htmlFor="m-signer">
          <select id="m-signer" className={selectClass} value={contact} onChange={(e) => setContact(e.target.value)}>
            {props.signers.map((p) => (
              <option key={p.contactId} value={p.contactId}>
                {p.name} · {p.relationship}
              </option>
            ))}
          </select>
        </Field>
      )}
      <p className="text-sm leading-relaxed">{props.sentence[contact]}</p>
      <SignatureBox key={contact} onChange={setImage} label="Sign here with your finger or mouse" />
      {props.mode === "here" && (
        <p className="text-xs text-nq-ink3">Recorded as signed in person on your device. They also get an email.</p>
      )}
      <FormError message={error} />
      <Foot
        pending={pending}
        label="Sign"
        onCancel={props.onClose}
        onOk={() => run(() => signMedication(props.formId, contact, image), props.onDone)}
      />
    </div>
  );
}

export function AskWindow({
  open,
  formId,
  signers,
  askedContactId,
  onClose,
  onDone,
}: {
  open: boolean;
  formId: string;
  /** Who can authorise medication and is in the app. */
  signers: Person[];
  askedContactId: string | null;
  onClose: () => void;
  onDone: Done;
}) {
  return (
    <Modal open={open} onClose={onClose} title={askedContactId ? "Remind to sign" : "Send to sign"}>
      <AskForm formId={formId} signers={signers} askedContactId={askedContactId} onClose={onClose} onDone={onDone} />
    </Modal>
  );
}

function AskForm(props: { formId: string; signers: Person[]; askedContactId: string | null; onClose: () => void; onDone: Done }) {
  const [contact, setContact] = useState(
    props.signers.find((p) => p.contactId === props.askedContactId)?.contactId ?? props.signers[0]?.contactId ?? "",
  );
  const { pending, error, run } = useAction();
  if (props.signers.length === 0) {
    return (
      <p className="text-sm text-nq-ink2">
        Nobody who can authorise medication is in the app yet. Use &quot;The parent signs here now&quot;, or add the parent to
        the app from the child&apos;s file.
      </p>
    );
  }
  return (
    <div className="space-y-3">
      <Field label="Who signs" htmlFor="m-ask">
        <select id="m-ask" className={selectClass} value={contact} onChange={(e) => setContact(e.target.value)}>
          {props.signers.map((p) => (
            <option key={p.contactId} value={p.contactId}>
              {p.name} · {p.relationship}
            </option>
          ))}
        </select>
      </Field>
      <p className="text-[13px] text-nq-ink2">They get an email with a link, and a line in their To do.</p>
      <FormError message={error} />
      <Foot
        pending={pending}
        label="Send"
        onCancel={props.onClose}
        onOk={() => run(() => askSignature(props.formId, contact), props.onDone)}
      />
    </div>
  );
}

export function VerbalWindow({
  open,
  formId,
  parents,
  today,
  now,
  onClose,
  onDone,
}: {
  open: boolean;
  formId: string;
  parents: Person[];
  today: string;
  now: string;
  onClose: () => void;
  onDone: Done;
}) {
  return (
    <Modal open={open} onClose={onClose} title="Verbal authorisation (emergency)">
      <VerbalForm formId={formId} parents={parents} today={today} now={now} onClose={onClose} onDone={onDone} />
    </Modal>
  );
}

function VerbalForm(props: { formId: string; parents: Person[]; today: string; now: string; onClose: () => void; onDone: Done }) {
  const [from, setFrom] = useState<"parent" | "doctor">("parent");
  const [name, setName] = useState(props.parents[0]?.name ?? "");
  const [calledOn, setCalledOn] = useState(props.today);
  const [calledAt, setCalledAt] = useState(props.now);
  const [phone, setPhone] = useState("");
  const [agreed, setAgreed] = useState("");
  const { pending, error, run } = useAction();
  return (
    <div className="space-y-3">
      <Choice
        label="Who gave permission"
        value={from}
        options={[
          { key: "parent", label: "A parent who can authorise" },
          { key: "doctor", label: "A doctor or 000" },
        ]}
        onChange={(v) => {
          setFrom(v);
          setName(v === "parent" ? (props.parents[0]?.name ?? "") : "");
        }}
      />
      {from === "doctor" && <p className="text-xs text-nq-ink3">Only if no parent who can authorise could be reached.</p>}
      <Field label="Name" htmlFor="m-v-name">
        <Input id="m-v-name" value={name} onChange={(e) => setName(e.target.value)} list="m-v-parents" />
        <datalist id="m-v-parents">
          {props.parents.map((p) => (
            <option key={p.contactId} value={p.name} />
          ))}
        </datalist>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Day of the call" htmlFor="m-v-on">
          <Input id="m-v-on" type="date" max={props.today} value={calledOn} onChange={(e) => setCalledOn(e.target.value)} />
        </Field>
        <Field label="Time of the call" htmlFor="m-v-at">
          <Input id="m-v-at" type="time" value={calledAt} onChange={(e) => setCalledAt(e.target.value)} />
        </Field>
      </div>
      <Field label="Phone number" htmlFor="m-v-phone">
        <Input id="m-v-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
      </Field>
      <Field label="What was agreed" htmlFor="m-v-agreed">
        <Input id="m-v-agreed" value={agreed} onChange={(e) => setAgreed(e.target.value)} />
      </Field>
      <p className="text-xs text-nq-ink3">
        The parents get an email at once with who gave permission, when and what was agreed. The form is still signed later.
      </p>
      <FormError message={error} />
      <Foot
        pending={pending}
        label="Save"
        onCancel={props.onClose}
        onOk={() => run(() => recordVerbal(props.formId, { from, name, calledOn, calledAt, phone, agreed }), props.onDone)}
      />
    </div>
  );
}

/** The sentence and the box a parent signs with, under the form they are writing (new or changed). */
export function AuthoriseBox({
  signer,
  childName,
  onChange,
}: {
  signer: { contactId: string; name: string };
  childName: string;
  onChange: (image: string | null) => void;
}) {
  return (
    <div className="space-y-2">
      <p className="text-sm leading-relaxed">
        I, {signer.name}, authorise the educators to give this medicine to {childName.split(" ")[0]} as written above.
      </p>
      <SignatureBox key={signer.contactId} onChange={onChange} label="Sign here with your finger or mouse" />
    </div>
  );
}

export type SheetBasics = { serviceId: string; dateFormat: DateFormat; timeZone: string; today: string };

export function ReceiveWindow({
  open,
  formId,
  content,
  people,
  initial,
  sheet,
  onClose,
  onDone,
}: {
  open: boolean;
  formId: string;
  content: FormContent;
  people: Person[];
  initial: Answers;
  sheet: SheetBasics;
  onClose: () => void;
  onDone: Done;
}) {
  return (
    <Modal open={open} onClose={onClose} title="Receive the medication" reading>
      <ReceiveForm formId={formId} content={content} people={people} initial={initial} sheet={sheet} onClose={onClose} onDone={onDone} />
    </Modal>
  );
}

function ReceiveForm(props: {
  formId: string;
  content: FormContent;
  people: Person[];
  initial: Answers;
  sheet: SheetBasics;
  onClose: () => void;
  onDone: Done;
}) {
  const label = (p: Person) => `${p.name} · ${p.relationship}`;
  const [who, setWho] = useState(props.people[0] ? label(props.people[0]) : "");
  return (
    <FormSheet
      kindKey="medication"
      title="Receiving the medication"
      content={props.content}
      answers={props.initial}
      links={{}}
      ctx={{ today: props.sheet.today }}
      serviceId={props.sheet.serviceId}
      dateFormat={props.sheet.dateFormat}
      timeZone={props.sheet.timeZone}
      canEdit
      startEditing
      bare
      noPrint
      saveLabel="Received"
      saveNote='With a "No" it is not received: give the box back and tell the parent.'
      onSave={(draft) => receiveMedicine(props.formId, who, draft)}
      onSaved={props.onDone}
      onCancel={props.onClose}
      top={
        <div className="px-6 pb-2">
          <Field label="Brought by" htmlFor="m-r-who">
            <Input id="m-r-who" value={who} onChange={(e) => setWho(e.target.value)} list="m-r-people" />
            <datalist id="m-r-people">
              {props.people.map((p) => (
                <option key={p.contactId} value={label(p)} />
              ))}
            </datalist>
          </Field>
        </div>
      }
    />
  );
}

export function DoseWindow({
  open,
  formId,
  childName,
  schedule,
  content,
  lastHome,
  givenToday,
  now,
  sheet,
  onClose,
  onDone,
}: {
  open: boolean;
  formId: string;
  childName: string;
  schedule: Schedule;
  content: FormContent;
  lastHome: string;
  givenToday: number;
  now: string;
  sheet: SheetBasics;
  onClose: () => void;
  onDone: Done;
}) {
  return (
    <Modal open={open} onClose={onClose} title={`Record a dose · ${childName}`} reading>
      <DoseForm
        formId={formId}
        schedule={schedule}
        content={content}
        lastHome={lastHome}
        givenToday={givenToday}
        now={now}
        sheet={sheet}
        onClose={onClose}
        onDone={onDone}
      />
    </Modal>
  );
}

function DoseForm(props: {
  formId: string;
  schedule: Schedule;
  content: FormContent;
  lastHome: string;
  givenToday: number;
  now: string;
  sheet: SheetBasics;
  onClose: () => void;
  onDone: Done;
}) {
  const s = props.schedule;
  const [day, setDay] = useState(props.sheet.today);
  const [time, setTime] = useState(props.now);
  const [outcome, setOutcome] = useState<Outcome>("given");
  const [dose, setDose] = useState(s.dosage);
  const [method, setMethod] = useState(s.method);
  const [reason, setReason] = useState("");
  const [isChecked, setChecked] = useState(false);
  const [image, setImage] = useState<string | null>(null);
  return (
    <FormSheet
      kindKey="medication"
      title="The dose"
      content={props.content}
      answers={{}}
      links={{}}
      ctx={{ today: props.sheet.today }}
      serviceId={props.sheet.serviceId}
      dateFormat={props.sheet.dateFormat}
      timeZone={props.sheet.timeZone}
      canEdit
      startEditing
      bare
      noPrint
      saveLabel="Save dose"
      saveNote="The parents get an email."
      onSave={(draft) =>
        recordDose(props.formId, { day, time, outcome, reason, dose, method, checked: isChecked, signature: image }, draft)
      }
      onSaved={props.onDone}
      onCancel={props.onClose}
      top={
        <div className="space-y-3 px-6 pb-2">
          <div className="rounded-lg bg-nq-warnbg px-3 py-2 text-[13px]">
            <p className="font-medium">
              {[s.medicine, s.dosage, s.timesText].filter(Boolean).join(" · ")}
            </p>
            {s.instructions && <p>Special instructions: {s.instructions}</p>}
            <p className="text-nq-ink2">
              Last given at home: {props.lastHome} · Given today: {props.givenToday}{s.perDay ? ` of ${s.perDay}` : ""}
            </p>
          </div>
          <Choice label="What happened" value={outcome} options={OUTCOMES} onChange={setOutcome} />
          <div className="grid grid-cols-2 gap-3">
            <Field label="Day" htmlFor="m-d-day">
              <Input id="m-d-day" type="date" value={day} min={s.start} max={props.sheet.today} onChange={(e) => setDay(e.target.value)} />
            </Field>
            <Field label="Time" htmlFor="m-d-time">
              <Input id="m-d-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            </Field>
          </div>
          {outcome === "given" ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Dose given" htmlFor="m-d-dose">
                  <Input id="m-d-dose" value={dose} onChange={(e) => setDose(e.target.value)} />
                </Field>
                <Field label="How it was given" htmlFor="m-d-how">
                  <Input id="m-d-how" value={method} onChange={(e) => setMethod(e.target.value)} />
                </Field>
              </div>
              <label className="flex cursor-pointer items-start gap-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={(e) => setChecked(e.target.checked)}
                  className="mt-0.5 size-4 shrink-0 accent-nq-acc"
                />
                <span>
                  <b className="font-medium">I checked before giving it</b>: right child, original container with the label, not
                  expired, right dose, right time and right way.
                </span>
              </label>
            </>
          ) : (
            <Field label={outcome === "refused" ? "What happened (optional)" : "Why it was not given"} htmlFor="m-d-why">
              <Input id="m-d-why" value={reason} onChange={(e) => setReason(e.target.value)} />
            </Field>
          )}
          <SignatureBox onChange={setImage} label="Your signature" />
        </div>
      }
    />
  );
}

export function HomeWindow({
  open,
  formId,
  today,
  now,
  onClose,
  onDone,
}: {
  open: boolean;
  formId: string;
  today: string;
  now: string;
  onClose: () => void;
  onDone: Done;
}) {
  return (
    <Modal open={open} onClose={onClose} title="Last dose at home">
      <HomeForm formId={formId} today={today} now={now} onClose={onClose} onDone={onDone} />
    </Modal>
  );
}

function HomeForm(props: { formId: string; today: string; now: string; onClose: () => void; onDone: Done }) {
  const [day, setDay] = useState(props.today);
  const [time, setTime] = useState(props.now);
  const { pending, error, run } = useAction();
  return (
    <div className="space-y-3">
      <p className="text-[13px] text-nq-ink2">The educator needs it before each dose.</p>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Day" htmlFor="m-h-day">
          <Input id="m-h-day" type="date" value={day} max={props.today} onChange={(e) => setDay(e.target.value)} />
        </Field>
        <Field label="Time" htmlFor="m-h-time">
          <Input id="m-h-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        </Field>
      </div>
      <FormError message={error} />
      <Foot pending={pending} label="Save" onCancel={props.onClose} onOk={() => run(() => noteHomeDose(props.formId, day, time), props.onDone)} />
    </div>
  );
}
