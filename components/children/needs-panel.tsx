"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/app-shell/modal";
import { Field, FormError, textareaClass } from "@/components/app-shell/form-parts";
import { Panel, Pill } from "@/components/app-shell/page-parts";
import { useAction } from "@/components/app-shell/use-action";
import { formatDate } from "@/lib/date-format";
import { setChildNeed } from "@/lib/children/actions";
import { builtPlanKinds } from "@/lib/care-plans/kinds";
import type { Dates } from "@/components/children/children-screen";
import { NEEDS, type ChildNeed, type NeedKey } from "@/lib/children/types";

/**
 * "Documents it needs" (Irene, 06/12/2026): the four checks of the child (medical condition plan, individual support
 * plan, parent requirements, court order or parenting plan). Ticking one says the child needs that document; it does
 * not create it: each document is made in its own menu, and a child that needs one and has none is what the coordinator
 * chases (the Children list and the report show it). Who changes it: who changes the child (edit); the rest only read.
 * Unticking asks why, and the reason is kept (nothing is lost).
 */
export function NeedsPanel({
  childId,
  firstName,
  needs,
  canEdit,
  dates,
}: {
  childId: string;
  firstName: string;
  needs: ChildNeed[];
  canEdit: boolean;
  dates: Dates;
}) {
  const [removing, setRemoving] = useState<NeedKey | null>(null);
  const [reason, setReason] = useState("");
  const tick = useAction();
  const untick = useAction();
  const since = new Map(needs.map((n) => [n.need, n.since]));
  const removingLabel = NEEDS.find((n) => n.key === removing)?.label ?? "";

  return (
    <>
      <Panel className="space-y-0.5 py-2.5">
        {NEEDS.map((n) => {
          const on = since.has(n.key);
          const day = since.get(n.key);
          return (
            <div key={n.key} className="flex items-center gap-2.5 rounded-md px-1 py-1 text-sm">
              {canEdit ? (
                <input
                  id={`need-${n.key}`}
                  type="checkbox"
                  checked={on}
                  disabled={tick.pending}
                  onChange={(e) => {
                    if (e.target.checked) tick.run(() => setChildNeed(childId, n.key, true, ""));
                    else {
                      setReason("");
                      untick.setError(null);
                      setRemoving(n.key);
                    }
                  }}
                  className="size-4"
                />
              ) : (
                <span className="flex size-4 items-center justify-center">
                  {on && <Check className="size-4 text-nq-warn" strokeWidth={2} />}
                </span>
              )}
              <label htmlFor={`need-${n.key}`} className={on ? "font-medium" : "text-nq-ink2"}>
                {n.label}
              </label>
              {on && day && (
                <span className="ml-auto flex items-center gap-2">
                  <Pill tone="warn">Needed</Pill>
                  <span className="text-xs text-nq-ink3">since {formatDate(day, dates.dateFormat, dates.timeZone)}</span>
                </span>
              )}
            </div>
          );
        })}
        {tick.error && <FormError message={tick.error} />}
        <p className="px-1 pt-1.5 text-xs text-nq-ink3">
          {canEdit
            ? `Tick what ${firstName} needs. It does not make the document: it makes it show as pending until it is made.`
            : `What ${firstName} needs. The coordinator changes it.`}
        </p>
      </Panel>
      <Modal open={removing !== null} onClose={() => setRemoving(null)} title={`${firstName} no longer needs this`}>
        <div className="space-y-3.5">
          <p className="text-sm text-nq-ink2">{removingLabel}</p>
          <Field label="Why" htmlFor="need-why">
            <textarea id="need-why" value={reason} onChange={(e) => setReason(e.target.value)} className={textareaClass} maxLength={500} />
          </Field>
          <p className="text-xs text-nq-ink3">
            The reason is kept with the date.
            {builtPlanKinds().some((k) => k.archivesWithNeed && k.need === removing) && " What is open for it is archived with this reason."}
          </p>
          <FormError message={untick.error} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRemoving(null)} disabled={untick.pending}>
              Cancel
            </Button>
            <Button
              disabled={untick.pending}
              onClick={() => removing && untick.run(() => setChildNeed(childId, removing, false, reason), () => setRemoving(null))}
            >
              {untick.pending ? "Saving..." : "Remove"}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
