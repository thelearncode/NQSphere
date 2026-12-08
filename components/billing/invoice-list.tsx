"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/app-shell/modal";
import { FormError, Notice } from "@/components/app-shell/form-parts";
import { Pill } from "@/components/app-shell/page-parts";
import { useAction } from "@/components/app-shell/use-action";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
import { decideInvoice } from "@/lib/billing/actions";
import { money } from "@/lib/billing/money";
import { invoiceState, type Invoice } from "@/lib/billing/types";

// The invoices, the same list for NQSphere (every service, and it says when one is paid) and for a service (theirs).

export type InvoiceRow = Invoice & {
  /** The dates, written the way the person likes them. */
  issued: string;
  due: string;
};

const COLUMNS: ListColumn[] = [
  { key: "number", label: "Invoice" },
  { key: "service", label: "Service" },
  { key: "description", label: "For" },
  { key: "issued", label: "Date", type: "date" },
  { key: "due", label: "Pay by", type: "date" },
  { key: "total", label: "Total", type: "number", align: "right" },
  { key: "status", label: "Status" },
  { key: "buttons", label: "", align: "right" },
];

export function InvoiceList({ invoices, today, manage = false }: { invoices: InvoiceRow[]; today: string; manage?: boolean }) {
  const { pending, error, setError, run } = useAction();
  const [notice, setNotice] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState<InvoiceRow | null>(null);

  const decide = (invoice: InvoiceRow, what: "paid" | "unpaid" | "cancel") =>
    run(
      () => decideInvoice(invoice.id, what),
      (message) => {
        setCancelling(null);
        setNotice(message);
      },
    );

  const rows: ListRow[] = invoices.map((i) => {
    const state = invoiceState(i, today);
    return {
      id: i.id,
      cells: {
        number: { value: i.number },
        service: { value: i.customer.name },
        description: { value: i.description },
        issued: { value: i.issueDate, show: i.issued, text: i.issued },
        due: { value: i.dueDate, show: i.due, text: i.due },
        total: { value: i.total, show: money(i.total) },
        status: { value: state.label, show: <Pill tone={state.tone}>{state.label}</Pill> },
        buttons: {
          show: (
            <span className="inline-flex gap-2 whitespace-nowrap">
              <Button asChild size="sm" variant="outline">
                <Link href={`/invoices/${i.id}`}>View</Link>
              </Button>
              {manage && i.status === "issued" && (
                <>
                  <Button size="sm" disabled={pending} onClick={() => decide(i, "paid")}>
                    Mark paid
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-nq-bad"
                    disabled={pending}
                    onClick={() => {
                      setError(null);
                      setCancelling(i);
                    }}
                  >
                    Cancel
                  </Button>
                </>
              )}
              {manage && i.status === "paid" && (
                <Button size="sm" variant="outline" disabled={pending} onClick={() => decide(i, "unpaid")}>
                  Not paid
                </Button>
              )}
            </span>
          ),
        },
      },
    };
  });

  return (
    <>
      <Notice message={notice} onClose={() => setNotice(null)} />
      <FormError message={cancelling ? null : error} />
      <DataList
        id={manage ? "invoices" : "our-invoices"}
        columns={manage ? COLUMNS : COLUMNS.filter((c) => c.key !== "service")}
        rows={rows}
        noun={["invoice", "invoices"]}
        empty="No invoices yet."
      />
      <Modal open={cancelling !== null} onClose={() => setCancelling(null)} title={`Cancel ${cancelling?.number ?? ""}?`}>
        <div className="space-y-3.5">
          <p className="text-sm text-nq-ink2">
            {cancelling?.customer.name} loses the course. What its people already completed stays, with their certificates.
          </p>
          <FormError message={error} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCancelling(null)}>
              Keep it
            </Button>
            <Button
              className="bg-nq-bad hover:bg-nq-bad/90"
              disabled={pending}
              onClick={() => cancelling && decide(cancelling, "cancel")}
            >
              Cancel the invoice
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
