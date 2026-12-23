"use client";

import { useState } from "react";
import { Bell, Info } from "lucide-react";
import { remindParent } from "@/lib/care-plans/actions";
import { REQUIREMENT_KIND } from "@/lib/care-plans/requirement";
import { Modal } from "@/components/app-shell/modal";
import { useAction } from "@/components/app-shell/use-action";
import { Button } from "@/components/ui/button";

// The buttons of Parent Requirements that are on the list and on the sheet (docs/base-parent-requirements.md; Irene,
// 16/12/2026): "Remind" and the (i) help, different for the staff and for a parent.

export function RemindButton({ planId, name }: { planId: string; name?: string }) {
  const [sent, setSent] = useState(false);
  const { pending, error, run } = useAction();
  return (
    <span className="inline-flex flex-col items-end gap-1">
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={pending || sent}
        onClick={() =>
          run(
            async () => {
              const result = await remindParent(REQUIREMENT_KIND, planId);
              return result.error !== undefined ? { error: result.error } : { ok: result.ok };
            },
            () => setSent(true),
          )
        }
      >
        <Bell className="size-4" strokeWidth={1.75} /> {sent ? "Reminder sent" : `Remind${name ? ` ${name}` : ""}`}
      </Button>
      {error && <span className="text-xs text-nq-bad">{error}</span>}
    </span>
  );
}

const HELP = {
  parent: [
    ["Your part", "Write what you need for your child and sign. If the educator wrote it, read it, change what is not right and sign."],
    ["Changes", "Before both signed, a change takes the signatures away: the other one signs again. Signed by both, it can't be changed."],
    ["Renewal", "It is checked again every 12 months."],
  ],
  staff: [
    ["One step", "Write it and sign. It goes to the parent by itself."],
    ["Signed", "It can't be changed: make a new copy. The signed one stays in force until the copy is signed."],
    ["Renewal", "12 months after it is created: To do 30 days before, and the Calendar."],
    ["Archiving", "Asks for a reason. It can still be read and printed in Archived."],
    ["Allergies and medical conditions", "They need a Medical Condition plan, not this."],
  ],
};

export function RequirementHelp({ parent }: { parent: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" variant="outline" size="sm" aria-label="What is this?" title="What is this?" onClick={() => setOpen(true)}>
        <Info className="size-4" strokeWidth={1.75} />
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Parent Requirements" reading>
        <dl className="space-y-3 text-[13px]">
          {HELP[parent ? "parent" : "staff"].map(([title, text]) => (
            <div key={title} className="grid gap-1 sm:grid-cols-[180px_1fr]">
              <dt className="text-nq-ink3">{title}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      </Modal>
    </>
  );
}
