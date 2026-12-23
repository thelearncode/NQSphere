"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/app-shell/modal";
import { Field, FormError, Notice } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { savePrices } from "@/lib/billing/actions";
import type { Prices } from "@/lib/billing/types";

// The prices of NQSphere, without GST (docs/base-facturacion.md).

export function PricesButton({ prices }: { prices: Prices }) {
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        Prices
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Prices (AUD, without GST)">
        <PricesForm
          prices={prices}
          onSaved={(message) => {
            setOpen(false);
            setNotice(message);
          }}
        />
      </Modal>
      <Notice message={notice} onClose={() => setNotice(null)} />
    </>
  );
}

function PricesForm({ prices, onSaved }: { prices: Prices; onSaved: (message: string) => void }) {
  const { pending, error, run } = useAction();
  const [fee, setFee] = useState(String(prices.monthlyFee));
  const [included, setIncluded] = useState(String(prices.includedGb));
  const [gbPrice, setGbPrice] = useState(String(prices.extraGbPrice));
  const [gst, setGst] = useState(prices.gstRegistered);

  const number = (id: string, label: string, value: string, set: (v: string) => void, step: string, hint?: string) => (
    <Field label={label} htmlFor={id} hint={hint}>
      <Input id={id} type="number" min={0} step={step} value={value} onChange={(e) => set(e.target.value)} />
    </Field>
  );

  return (
    <form
      className="space-y-3.5"
      onSubmit={(e) => {
        e.preventDefault();
        run(
          () =>
            savePrices({
              monthlyFee: Number(fee),
              includedGb: Number(included),
              extraGbPrice: Number(gbPrice),
              gstRegistered: gst,
            }),
          onSaved,
        );
      }}
    >
      {number("monthly-fee", "Monthly fee for the app", fee, setFee, "0.01", "A service can have its own in Plans.")}
      {number("included-gb", "Storage included (GB)", included, setIncluded, "1")}
      {number("gb-price", "Extra storage, per GB a month", gbPrice, setGbPrice, "0.01", "0: extra storage is not for sale.")}
      <label className="flex items-center gap-2 text-[13px]">
        <input type="checkbox" checked={gst} onChange={(e) => setGst(e.target.checked)} />
        Registered for GST: 10% is added
      </label>
      <FormError message={error} />
      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : "Save"}
        </Button>
      </div>
    </form>
  );
}
