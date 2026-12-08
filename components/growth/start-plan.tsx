"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/app-shell/modal";
import { Field, FormError, selectClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { startPlan } from "@/lib/growth/actions";

/** "Start my Growth Plan" (the educator, for themself), or "Start a plan" (the coordinator picks the educator). */
export function StartPlan({ educators, label }: { educators: { id: string; name: string }[]; label: string }) {
  const [open, setOpen] = useState(false);
  const [educatorId, setEducatorId] = useState(educators.length === 1 ? educators[0].id : "");
  const { pending, error, run } = useAction();
  const one = educators.length === 1;

  function start(id: string) {
    run(
      () => startPlan(id),
      () => setOpen(false),
    );
  }

  if (one) {
    return (
      <div className="space-y-2">
        <Button type="button" disabled={pending} onClick={() => start(educators[0].id)}>
          <Plus className="size-4" strokeWidth={1.75} /> {pending ? "Starting..." : label}
        </Button>
        <FormError message={error} />
      </div>
    );
  }
  return (
    <>
      <Button type="button" onClick={() => setOpen(true)} disabled={educators.length === 0}>
        <Plus className="size-4" strokeWidth={1.75} /> {label}
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Start a Growth Plan">
        <div className="space-y-3">
          <Field
            label="Educator"
            htmlFor="start-plan-educator"
            hint="Only educators without an open plan, and that you coordinate."
          >
            <select
              id="start-plan-educator"
              value={educatorId}
              onChange={(e) => setEducatorId(e.target.value)}
              className={selectClass}
            >
              <option value="">Choose an educator</option>
              {educators.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </select>
          </Field>
          <FormError message={error} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" disabled={pending} onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="button" disabled={pending || !educatorId} onClick={() => start(educatorId)}>
              {pending ? "Starting..." : "Start plan"}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
