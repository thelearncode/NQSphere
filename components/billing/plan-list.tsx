"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/app-shell/modal";
import { Field, FormError, Notice } from "@/components/app-shell/form-parts";
import { Pill } from "@/components/app-shell/page-parts";
import { useAction } from "@/components/app-shell/use-action";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
import { setPlan } from "@/lib/billing/actions";
import { money } from "@/lib/billing/money";
import type { ServicePlan } from "@/lib/billing/types";

// Platform -> Invoices -> Plans (docs/base-facturacion.md): what each service pays every month, and from when.

export type PlanRow = ServicePlan & {
  /** billingFrom written the way the person likes it. */
  from: string | null;
};

const COLUMNS: ListColumn[] = [
  { key: "name", label: "Service" },
  { key: "fee", label: "Monthly fee", type: "number", align: "right" },
  { key: "from", label: "Charged from", type: "date" },
  { key: "extra", label: "Extra storage", type: "number", align: "right" },
  { key: "status", label: "Status" },
  { key: "buttons", label: "", align: "right" },
];

export function PlanList({
  plans,
  standardFee,
  earliest,
  views,
}: {
  plans: PlanRow[];
  standardFee: number;
  /** The first day "Charged from" can be: the first of last month. */
  earliest: string;
  views?: React.ReactNode;
}) {
  const [editing, setEditing] = useState<PlanRow | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const rows: ListRow[] = plans.map((p) => {
    const fee = p.monthlyFee ?? standardFee;
    const status = p.active ? "Active" : "Archived";
    return {
      id: p.serviceId,
      cells: {
        name: { value: p.name },
        fee: {
          value: fee,
          show: (
            <>
              {money(fee)} {p.monthlyFee === null && <span className="text-nq-ink3">(standard)</span>}
            </>
          ),
        },
        from: { value: p.billingFrom, show: p.from ?? <span className="text-nq-ink3">Not charged</span>, text: p.from ?? "" },
        extra: { value: p.extraGb, show: p.extraGb ? `+${p.extraGb} GB` : "—" },
        status: { value: status, show: <Pill tone={p.active ? "ok" : "neutral"}>{status}</Pill> },
        buttons: {
          show: (
            <Button size="sm" variant="outline" onClick={() => setEditing(p)}>
              Edit
            </Button>
          ),
        },
      },
    };
  });

  return (
    <>
      <Notice message={notice} onClose={() => setNotice(null)} />
      <DataList id="plans" columns={COLUMNS} rows={rows} noun={["service", "services"]} empty="No services yet." actions={views} />
      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing?.name ?? ""}>
        {editing && (
          <PlanForm
            key={editing.serviceId}
            plan={editing}
            standardFee={standardFee}
            earliest={earliest}
            onSaved={(message) => {
              setEditing(null);
              setNotice(message);
            }}
          />
        )}
      </Modal>
    </>
  );
}

function PlanForm({
  plan,
  standardFee,
  earliest,
  onSaved,
}: {
  plan: PlanRow;
  standardFee: number;
  earliest: string;
  onSaved: (message: string) => void;
}) {
  const { pending, error, run } = useAction();
  const [fee, setFee] = useState(plan.monthlyFee === null ? "" : String(plan.monthlyFee));
  const [from, setFrom] = useState(plan.billingFrom ?? "");

  return (
    <form
      className="space-y-3.5"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => setPlan(plan.serviceId, fee.trim() === "" ? null : Number(fee), from || null), onSaved);
      }}
    >
      <Field label="Monthly fee (AUD, without GST)" htmlFor="plan-fee" hint={`Empty: the standard one, ${money(standardFee)}.`}>
        <Input id="plan-fee" type="number" min={0} step="0.01" value={fee} onChange={(e) => setFee(e.target.value)} />
      </Field>
      <Field label="Charged from" htmlFor="plan-from" hint="Empty: not charged. Part of a first month is charged by the days.">
        <Input id="plan-from" type="date" min={plan.billingFrom && plan.billingFrom < earliest ? plan.billingFrom : earliest} value={from} onChange={(e) => setFrom(e.target.value)} />
      </Field>
      <FormError message={error} />
      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : "Save"}
        </Button>
      </div>
    </form>
  );
}
