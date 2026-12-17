"use client";

import { useState } from "react";
import { Siren } from "lucide-react";
import { recordEmergency } from "@/lib/medication/actions";
import { Modal } from "@/components/app-shell/modal";
import { Field, FormError, Notice } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { SignatureBox } from "@/components/signature/signature-box";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// "Emergency dose" (docs/base-medication.md, NQSphere; Opción): a dose in an anaphylaxis or asthma emergency with no
// form for that medicine, which the law allows without authorisation (regulation 94). First the child, then this record.

type Props = {
  /** The children the person looks after. */
  childOptions: { id: string; name: string }[];
  /** The child already chosen (the list filtered by one). */
  childId?: string;
  today: string;
  now: string;
};

export function EmergencyDoseButton(props: Props) {
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  return (
    <>
      <Button type="button" size="sm" variant="outline" className="border-nq-bad text-nq-bad" onClick={() => setOpen(true)}>
        <Siren className="size-4" strokeWidth={1.75} /> Emergency dose
      </Button>
      <Notice message={notice} onClose={() => setNotice(null)} />
      <Modal open={open} onClose={() => setOpen(false)} title="Emergency dose" reading>
        <EmergencyForm
          {...props}
          onClose={() => setOpen(false)}
          onDone={(message) => {
            setOpen(false);
            setNotice(message);
          }}
        />
      </Modal>
    </>
  );
}

function EmergencyForm({
  childOptions,
  childId: first,
  today,
  now,
  onClose,
  onDone,
}: Props & { onClose: () => void; onDone: (message: string) => void }) {
  const [input, setInput] = useState({
    childId: childOptions.find((c) => c.id === first)?.id ?? (childOptions.length === 1 ? childOptions[0].id : ""),
    day: today,
    time: now,
    medicine: "",
    dose: "",
    method: "",
    called000: "",
    parentTold: "",
    parentToldName: "",
    notes: "",
  });
  const [image, setImage] = useState<string | null>(null);
  const { pending, error, run } = useAction();
  const set = (key: keyof typeof input) => (e: { target: { value: string } }) => setInput((v) => ({ ...v, [key]: e.target.value }));
  const field = (key: keyof typeof input, label: string, type = "text") => (
    <Field label={label} htmlFor={`m-e-${key}`}>
      <Input id={`m-e-${key}`} type={type} value={input[key]} max={type === "date" ? today : undefined} onChange={set(key)} />
    </Field>
  );
  return (
    <div className="space-y-3">
      <p className="rounded-lg bg-nq-warnbg px-3 py-2 text-[13px]">
        Only for an anaphylaxis or asthma emergency with no form for the medicine. First the child and 000, then this record.
      </p>
      <Field label="Child" htmlFor="m-e-childId">
        <select
          id="m-e-childId"
          className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
          value={input.childId}
          onChange={set("childId")}
        >
          <option value="">Choose...</option>
          {childOptions.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </Field>
      {field("medicine", "Medicine")}
      <div className="grid grid-cols-2 gap-3">
        {field("dose", "Dose given")}
        {field("method", "How it was given")}
        {field("day", "Day", "date")}
        {field("time", "Time", "time")}
        {field("called000", "000 called at", "time")}
        {field("parentTold", "Parent told at", "time")}
      </div>
      {field("parentToldName", "Parent told (name)")}
      {field("notes", "What happened")}
      <SignatureBox onChange={setImage} label="Your signature" />
      <p className="text-xs text-nq-ink3">The parents get an email. Write the incident report too.</p>
      <FormError message={error} />
      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="outline" disabled={pending} onClick={onClose}>
          Cancel
        </Button>
        <Button type="button" disabled={pending} onClick={() => run(() => recordEmergency({ ...input, signature: image }), onDone)}>
          {pending ? "Saving..." : "Save"}
        </Button>
      </div>
    </div>
  );
}
