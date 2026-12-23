"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/app-shell/modal";
import { FormError, Notice } from "@/components/app-shell/form-parts";
import { Panel } from "@/components/app-shell/page-parts";
import { useAction } from "@/components/app-shell/use-action";
import { setStorage } from "@/lib/billing/actions";
import { money } from "@/lib/billing/money";
import { STORAGE_STEPS, type MyPlan } from "@/lib/billing/types";
import { formatSize, GB } from "@/lib/shared-files/types";

// The extra storage of a service: its admin changes it from one month to another (docs/base-facturacion.md). It cannot
// go below what Shared Files takes (the database checks it too).

export function StorageCard({ plan, used }: { plan: MyPlan; used: number | null }) {
  const { pending, error, setError, run } = useAction();
  const [asked, setAsked] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const forSale = plan.newPricePerGb > 0;
  /** More costs today's price; less keeps the one agreed. */
  const priceOf = (gb: number) => (gb > plan.extraGb ? plan.newPricePerGb : plan.pricePerGb);
  const monthly = (gb: number) => {
    const amount = Math.round(gb * priceOf(gb) * 100) / 100;
    return amount ? `${money(amount)}${plan.gst ? " + GST" : ""} a month` : "No extra cost";
  };

  return (
    <Panel>
      <Notice message={notice} onClose={() => setNotice(null)} />
      <h2 className="text-base font-medium">Storage</h2>
      <p className="mt-1 text-sm text-nq-ink2">
        {plan.includedGb} GB included{plan.extraGb ? `, plus ${plan.extraGb} GB extra (${monthly(plan.extraGb)})` : ""}.
        {used !== null && ` Your files take ${formatSize(used)}.`}
      </p>
      {!forSale && !plan.extraGb ? (
        <p className="mt-3 text-[13px] text-nq-ink3">Extra storage is not for sale yet.</p>
      ) : (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-[13px] text-nq-ink2">Extra:</span>
          {STORAGE_STEPS.map((gb) => (
            <Button
              key={gb}
              size="sm"
              variant={gb === plan.extraGb ? "default" : "outline"}
              aria-pressed={gb === plan.extraGb}
              disabled={pending || (gb > plan.extraGb && !forSale) || (gb < plan.extraGb && (used ?? 0) > (plan.includedGb + gb) * GB)}
              onClick={() => {
                if (gb === plan.extraGb) return;
                setError(null);
                setAsked(gb);
              }}
            >
              {gb ? `+${gb} GB` : "None"}
            </Button>
          ))}
        </div>
      )}
      <Modal open={asked !== null} onClose={() => setAsked(null)} title="Change the extra storage?">
        {asked !== null && (
          <div className="space-y-3.5 text-sm">
            <p className="font-medium">
              {asked ? `+${asked} GB, ${plan.includedGb + asked} GB in all` : `No extra, ${plan.includedGb} GB in all`}
            </p>
            <p className="text-nq-ink2">{monthly(asked)}. Each day is charged for the most you had that day.</p>
            <FormError message={error} />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setAsked(null)}>
                Cancel
              </Button>
              <Button
                disabled={pending}
                onClick={() =>
                  run(
                    () => setStorage(asked, priceOf(asked)),
                    (message) => {
                      setAsked(null);
                      setNotice(message);
                    },
                  )
                }
              >
                {pending ? "Saving..." : "Change it"}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </Panel>
  );
}
