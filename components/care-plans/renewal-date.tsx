"use client";

import { useState } from "react";
import { FormError } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { setRenewal } from "@/lib/care-plans/actions";

/**
 * Under the Renewal date of a plan that is only read and not yet signed by everybody (sent, with the coordinator): the
 * coordinator and the educator change it. Once signed, nothing is touched (Irene, 23/12/2026). One control for the four
 * kinds of plan.
 */
export function RenewalDate({ kindKey, planId, date }: { kindKey: string; planId: string; date: string }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(date);
  const { pending, error, run } = useAction();

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => {
          setValue(date);
          setOpen(true);
        }}
        className="mt-1 text-[13px] font-medium text-nq-acc hover:underline"
      >
        Change date
      </button>
    );
  }
  return (
    <div className="mt-2 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <Input type="date" aria-label="New renewal date" value={value} onChange={(e) => setValue(e.target.value)} className="w-44 bg-white" />
        <Button type="button" size="sm" disabled={pending || !value} onClick={() => run(() => setRenewal(kindKey, planId, value), () => setOpen(false))}>
          {pending ? "Saving..." : "Save date"}
        </Button>
        <Button type="button" size="sm" variant="outline" disabled={pending} onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
      <FormError message={error} />
    </div>
  );
}
