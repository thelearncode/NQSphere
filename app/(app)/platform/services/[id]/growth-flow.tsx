"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/app-shell/modal";
import { Panel, Pill } from "@/components/app-shell/page-parts";
import { FormError } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { NAME_MAX, ruleOf, type Flow, type FlowStep } from "@/lib/growth/flow";
import { resetGrowthFlow, saveGrowthFlow } from "@/lib/growth/flow-actions";

// Platform > Services > the service > Processes > Growth Plan > Edit flow (docs/base-growth-plan.md, point 3; Irene,
// 06/12/2026: layer 1). The steps are data: their names, the order of the first two and what is on. What a step is called
// here is what the plan page of that service shows. How often a check-in is due and the message to the parents are not here:
// the service sets them itself (Irene, 08/12/2026; components/growth/growth-settings.tsx).

export function GrowthFlow({ serviceId, flow, own }: { serviceId: string; flow: Flow; own: boolean }) {
  const [open, setOpen] = useState(false);
  const [steps, setSteps] = useState<FlowStep[]>(flow.steps);
  const save = useAction();
  const reset = useAction();

  function openEditor() {
    setSteps(flow.steps);
    setOpen(true);
  }
  const change = (i: number, patch: Partial<FlowStep>) =>
    setSteps((list) => list.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  // Only the first two steps (self-assessment and goals) can swap.
  const swap = () => setSteps((list) => [list[1], list[0], ...list.slice(2)]);

  return (
    <>
      <Panel className="flex flex-wrap items-center gap-3 py-3">
        <div className="min-w-0 flex-1">
          <p className="font-medium">Growth Plan</p>
          <p className="text-[13px] text-nq-ink2">
            {flow.steps
              .filter((s) => s.on)
              .map((s) => s.name)
              .join(" → ")}
          </p>
        </div>
        <Pill tone={own ? "accent" : "neutral"}>{own ? "Its own flow" : "Usual flow"}</Pill>
        <Button type="button" variant="outline" size="sm" onClick={openEditor}>
          Edit flow
        </Button>
      </Panel>

      <Modal open={open} onClose={() => setOpen(false)} title="Edit flow · Growth Plan" wide>
        <div className="space-y-4">
          <p className="text-[13px] text-nq-ink2">
            These names and this order are what the Growth Plan of this service shows. The self-assessment and the goals
            can change places; the agreement, the check-ins, the family feedback and the closing review keep their
            order. Only the self-assessment and the family feedback can be turned off: the plan depends on the rest. How
            often a check-in is due and the message to the parents are set by the service, in People &gt; Growth Plans.
          </p>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[13px] text-nq-ink3">
                <th className="w-10 py-1.5 font-normal">#</th>
                <th className="py-1.5 font-normal">Name</th>
                <th className="w-16 py-1.5 font-normal">On</th>
                <th className="w-24 py-1.5 font-normal">Order</th>
              </tr>
            </thead>
            <tbody>
              {steps.map((s, i) => {
                const rule = ruleOf(s.key);
                return (
                  <tr key={s.key} className="border-t border-nq-line">
                    <td className="py-2 text-nq-ink3">{i + 1}</td>
                    <td className="py-2 pr-3">
                      <Input
                        aria-label={`Name of ${rule.label}`}
                        value={s.name}
                        maxLength={NAME_MAX}
                        onChange={(e) => change(i, { name: e.target.value })}
                        className="h-8 bg-white"
                      />
                    </td>
                    <td className="py-2">
                      <input
                        type="checkbox"
                        aria-label={`${rule.label} on`}
                        checked={s.on}
                        disabled={!rule.optional}
                        onChange={(e) => change(i, { on: e.target.checked })}
                        className="size-4 accent-nq-acc disabled:opacity-60"
                      />
                    </td>
                    <td className="py-2">
                      {i < 2 ? (
                        <button
                          type="button"
                          aria-label={i === 0 ? "Move down" : "Move up"}
                          title={i === 0 ? "Move down" : "Move up"}
                          onClick={swap}
                          className="rounded p-1 text-nq-ink3 hover:bg-nq-hover hover:text-nq-ink2"
                        >
                          {i === 0 ? (
                            <ArrowDown className="size-4" strokeWidth={1.75} />
                          ) : (
                            <ArrowUp className="size-4" strokeWidth={1.75} />
                          )}
                        </button>
                      ) : (
                        <span className="text-nq-ink3">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <FormError message={save.error ?? reset.error} />
          <div className="flex flex-wrap justify-end gap-2">
            {own && (
              <Button
                type="button"
                variant="outline"
                className="mr-auto"
                disabled={save.pending || reset.pending}
                onClick={() =>
                  reset.run(
                    () => resetGrowthFlow(serviceId),
                    () => setOpen(false),
                  )
                }
              >
                Use the usual flow
              </Button>
            )}
            <Button type="button" variant="outline" disabled={save.pending} onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={save.pending || reset.pending}
              onClick={() =>
                save.run(
                  () => saveGrowthFlow(serviceId, { steps }),
                  () => setOpen(false),
                )
              }
            >
              {save.pending ? "Saving..." : "Save flow"}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
