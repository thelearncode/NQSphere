"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/app-shell/modal";
import { Field, FormError, Notice } from "@/components/app-shell/form-parts";
import { Pill } from "@/components/app-shell/page-parts";
import { useAction } from "@/components/app-shell/use-action";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
import { cancelInvoice, markInvoice } from "@/lib/billing/actions";
import { money } from "@/lib/billing/money";
import { invoiceState, type Invoice } from "@/lib/billing/types";

// What is to be invoiced (docs/base-facturacion.md). The same list for NQSphere, that marks each one as done when she
// makes it in her accounting system, and for the admin of a service, that only sees what was charged.

export type InvoiceRow = Invoice & {
  /** The dates, written the way the person likes them. */
  issued: string;
  done: string | null;
};

const COLUMNS: ListColumn[] = [
  { key: "number", label: "Ref", className: "whitespace-nowrap" },
  { key: "service", label: "Service" },
  { key: "description", label: "For" },
  { key: "issued", label: "Date", type: "date" },
  { key: "total", label: "Total", type: "number", align: "right" },
  { key: "status", label: "Status" },
  // What the accounting system asks for: in Export to Excel.
  { key: "legalName", label: "Legal name", exportOnly: true },
  { key: "abn", label: "ABN", exportOnly: true },
  { key: "address", label: "Address", exportOnly: true },
  { key: "email", label: "Email", exportOnly: true },
  { key: "subtotal", label: "Subtotal", type: "number", align: "right", exportOnly: true },
  { key: "gst", label: "GST", type: "number", align: "right", exportOnly: true },
  { key: "invoicedOn", label: "Invoiced on", type: "date", exportOnly: true },
  { key: "invoicedRef", label: "Your invoice number", exportOnly: true },
  { key: "buttons", label: "", align: "right" },
];

/** The admin of a service sees what was charged, not how NQSphere handles it. */
const CHARGES: ListColumn[] = ["issued", "description", "total"].flatMap((key) => COLUMNS.filter((c) => c.key === key));

export function InvoiceList({
  invoices,
  today,
  manage = false,
  views,
}: {
  invoices: InvoiceRow[];
  today: string;
  manage?: boolean;
  /** The selector of views of the screen, on the row of the search box. */
  views?: React.ReactNode;
}) {
  const { pending, error, setError, run } = useAction();
  const [notice, setNotice] = useState<string | null>(null);
  const [marking, setMarking] = useState<InvoiceRow | null>(null);
  const [cancelling, setCancelling] = useState<InvoiceRow | null>(null);
  const [on, setOn] = useState(today);
  const [ref, setRef] = useState("");

  const done = (message: string) => {
    setMarking(null);
    setCancelling(null);
    setNotice(message);
  };

  const shown = manage ? invoices : invoices.filter((i) => i.status !== "void");
  const rows: ListRow[] = shown.map((i) => {
    const state = invoiceState(i);
    const pendingOne = i.status !== "void" && !i.invoicedOn;
    return {
      id: i.id,
      cells: {
        number: { value: i.number },
        service: { value: i.customer.name },
        description: { value: i.description },
        issued: { value: i.issueDate, show: i.issued, text: i.issued },
        total: { value: i.total, show: money(i.total) },
        status: {
          value: state.label,
          also: i.invoicedRef,
          show: (
            <span className="inline-flex flex-wrap items-center gap-2">
              <Pill tone={state.tone}>{state.label}</Pill>
              {i.done && <span className="text-[13px] text-nq-ink2">{[i.done, i.invoicedRef].filter(Boolean).join(" · ")}</span>}
            </span>
          ),
        },
        legalName: { value: i.customer.legalName || i.customer.name },
        abn: { value: i.customer.abn },
        address: { value: i.customer.address },
        email: { value: i.customer.email },
        subtotal: { value: i.subtotal },
        gst: { value: i.gst },
        invoicedOn: { value: i.invoicedOn, text: i.done ?? "" },
        invoicedRef: { value: i.invoicedRef },
        buttons: {
          show: (
            <span className="inline-flex gap-2 whitespace-nowrap">
              <Button asChild size="sm" variant="outline">
                <Link href={`/invoices/${i.id}`}>View</Link>
              </Button>
              {pendingOne && (
                <>
                  <Button
                    size="sm"
                    onClick={() => {
                      setError(null);
                      setOn(today);
                      setRef("");
                      setMarking(i);
                    }}
                  >
                    Mark as done
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-nq-bad"
                    onClick={() => {
                      setError(null);
                      setCancelling(i);
                    }}
                  >
                    Cancel
                  </Button>
                </>
              )}
              {i.invoicedOn && i.status !== "void" && (
                <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => markInvoice(i.id, null, ""), done)}>
                  Undo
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
      <FormError message={marking || cancelling ? null : error} />
      <DataList
        id={manage ? "invoices" : "charges"}
        columns={manage ? COLUMNS : CHARGES}
        rows={rows}
        noun={manage ? ["invoice", "invoices"] : ["charge", "charges"]}
        empty={manage ? "Nothing to invoice yet." : "Nothing has been charged yet."}
        actions={views}
        output={manage ? { title: "Invoices to make", fileName: "invoices-to-make" } : undefined}
      />
      <Modal open={marking !== null} onClose={() => setMarking(null)} title={`Mark ${marking?.number ?? ""} as done`}>
        <form
          className="space-y-3.5"
          onSubmit={(e) => {
            e.preventDefault();
            if (marking) run(() => markInvoice(marking.id, on, ref), done);
          }}
        >
          <p className="text-sm text-nq-ink2">
            {marking?.customer.name} · {marking ? money(marking.total) : ""}
          </p>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Day you made it" htmlFor="invoiced-on">
              <Input id="invoiced-on" type="date" required value={on} onChange={(e) => setOn(e.target.value)} />
            </Field>
            <Field label="Your invoice number" htmlFor="invoiced-ref" hint="Optional">
              <Input id="invoiced-ref" value={ref} onChange={(e) => setRef(e.target.value)} />
            </Field>
          </div>
          <FormError message={error} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setMarking(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving..." : "Mark as done"}
            </Button>
          </div>
        </form>
      </Modal>
      <Modal open={cancelling !== null} onClose={() => setCancelling(null)} title={`Cancel ${cancelling?.number ?? ""}?`}>
        <div className="space-y-3.5">
          <p className="text-sm text-nq-ink2">
            {cancelling?.kind === "course"
              ? `${cancelling.customer.name} loses the course. What its people already completed stays, with their certificates.`
              : "It is not made again for that month."}
          </p>
          <FormError message={error} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCancelling(null)}>
              Keep it
            </Button>
            <Button
              className="bg-nq-bad hover:bg-nq-bad/90"
              disabled={pending}
              onClick={() => cancelling && run(() => cancelInvoice(cancelling.id), done)}
            >
              Cancel it
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
