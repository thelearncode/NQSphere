"use client";

import { useState } from "react";
import { CheckSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/app-shell/modal";
import { Field, FormError } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { PeoplePicker } from "@/components/meetings/people-picker";
import { saveAction } from "@/lib/meetings/actions";
import { ACTION_MAX, type TeamPerson } from "@/lib/meetings/types";

// A new action: what, who and by when. The same from the Actions tab, a decision and an agenda item. Choosing several
// people makes one for each, so each one marks their own.

function ActionForm({
  team,
  link,
  onDone,
}: {
  team: TeamPerson[];
  link: { decisionId?: string; meetingId?: string; itemId?: string };
  onDone: (message: string) => void;
}) {
  const [title, setTitle] = useState("");
  const [assignees, setAssignees] = useState<string[]>([]);
  const [due, setDue] = useState("");
  const { pending, error, run } = useAction();
  return (
    <div className="space-y-3">
      <Field label="What has to be done" htmlFor="act-title">
        <Input id="act-title" value={title} maxLength={ACTION_MAX} onChange={(e) => setTitle(e.target.value)} />
      </Field>
      <Field label="Who does it" htmlFor="act-who">
        <PeoplePicker id="act-who" team={team} value={assignees} onChange={setAssignees} />
      </Field>
      <Field label="By when (optional)" htmlFor="act-due">
        <Input id="act-due" type="date" value={due} onChange={(e) => setDue(e.target.value)} />
      </Field>
      <FormError message={error} />
      <div className="flex justify-end">
        <Button type="button" disabled={pending} onClick={() => run(() => saveAction({ title, assignees, due, ...link }), onDone)}>
          Save
        </Button>
      </div>
    </div>
  );
}

export function ActionButton({
  team,
  label = "Action",
  variant = "outline",
  decisionId,
  meetingId,
  itemId,
  onSaved,
}: {
  team: TeamPerson[];
  label?: string;
  variant?: "default" | "outline";
  decisionId?: string;
  meetingId?: string;
  itemId?: string;
  onSaved?: (message: string) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" size="sm" variant={variant} onClick={() => setOpen(true)}>
        <CheckSquare />
        {label}
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title="New action">
        <ActionForm
          team={team}
          link={{ decisionId, meetingId, itemId }}
          onDone={(message) => {
            setOpen(false);
            onSaved?.(message);
          }}
        />
      </Modal>
    </>
  );
}
