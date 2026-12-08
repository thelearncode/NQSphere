"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/app-shell/modal";
import { Field, FormError, Notice, textareaClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { saveBillingSettings } from "@/lib/billing/actions";
import type { BillingSettings } from "@/lib/billing/types";

// What NQSphere puts on its invoices.

export function InvoiceDetails({ settings }: { settings: BillingSettings }) {
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        Invoice details
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Invoice details">
        <DetailsForm
          settings={settings}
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

function DetailsForm({ settings, onSaved }: { settings: BillingSettings; onSaved: (message: string) => void }) {
  const { pending, error, run } = useAction();
  const [values, setValues] = useState(settings);
  const set = (change: Partial<BillingSettings>) => setValues((v) => ({ ...v, ...change }));

  const text = (key: "businessName" | "abn" | "address" | "email" | "prefix", label: string, hint?: string) => (
    <Field label={label} htmlFor={key} hint={hint}>
      <Input id={key} value={values[key]} onChange={(e) => set({ [key]: e.target.value })} />
    </Field>
  );

  return (
    <form
      className="max-h-[75vh] space-y-3.5 overflow-y-auto"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => saveBillingSettings(values), onSaved);
      }}
    >
      {text("businessName", "Business name")}
      {text("abn", "ABN", "11 digits")}
      {text("address", "Address")}
      {text("email", "Email for invoices")}
      <label className="flex items-center gap-2 text-[13px]">
        <input type="checkbox" checked={values.gstRegistered} onChange={(e) => set({ gstRegistered: e.target.checked })} />
        Registered for GST: 10% is added to the price
      </label>
      <Field label="How to pay" htmlFor="paymentDetails" hint="Bank account, BSB, reference...">
        <textarea
          id="paymentDetails"
          className={textareaClass}
          value={values.paymentDetails}
          onChange={(e) => set({ paymentDetails: e.target.value })}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Days to pay" htmlFor="paymentDays">
          <Input
            id="paymentDays"
            type="number"
            min={0}
            max={120}
            value={values.paymentDays}
            onChange={(e) => set({ paymentDays: Number(e.target.value) })}
          />
        </Field>
        {text("prefix", "Number starts with")}
      </div>
      <FormError message={error} />
      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : "Save"}
        </Button>
      </div>
    </form>
  );
}
