import { money } from "@/lib/billing/money";
import type { Invoice } from "@/lib/billing/types";

// What is to be invoiced, on one page: everything needed to create it in the accounting system (docs/base-facturacion.md).
// It is not a tax invoice: that one is made there.

export function InvoiceSheet({ invoice, issued, done }: { invoice: Invoice; issued: string; done: string | null }) {
  const { customer } = invoice;
  const line = (value: string) => value && <p className="whitespace-pre-line">{value}</p>;
  const lines = invoice.lines.length ? invoice.lines : [{ label: invoice.description, amount: invoice.subtotal }];
  return (
    <article className="mx-auto max-w-[800px] rounded-[14px] border border-nq-line bg-white p-8 print:max-w-none print:border-0 print:p-0 sm:p-12">
      <header className="flex flex-wrap items-start justify-between gap-6">
        <div className="text-[13px] text-nq-ink2">
          <p className="text-nq-ink3">Customer</p>
          <p className="text-base font-medium text-nq-ink">{customer.legalName || customer.name}</p>
          {customer.legalName && customer.legalName !== customer.name && <p>{customer.name}</p>}
          <p>{customer.abn ? `ABN ${customer.abn}` : "No ABN written"}</p>
          {line(customer.address)}
          {line(customer.email)}
        </div>
        <div className="text-right text-[13px] text-nq-ink2">
          <h1 className="text-2xl font-medium text-nq-ink">To invoice</h1>
          <p>Ref {invoice.number}</p>
          <p>Date: {issued}</p>
          {invoice.status === "void" ? (
            <p className="font-medium text-nq-bad">Cancelled</p>
          ) : (
            done && (
              <p className="font-medium text-nq-ok">
                Invoiced on {done}
                {invoice.invoicedRef ? ` · ${invoice.invoicedRef}` : ""}
              </p>
            )
          )}
        </div>
      </header>

      <table className="mt-8 w-full text-sm">
        <thead>
          <tr className="border-b border-nq-line2 text-left text-[13px] text-nq-ink3">
            <th className="py-2 font-normal">Description</th>
            <th className="py-2 text-right font-normal">Amount</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((l, i) => (
            <tr key={i} className="border-b border-nq-line">
              <td className="py-3">{l.label}</td>
              <td className="py-3 text-right">{money(l.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <dl className="ml-auto mt-3 grid w-60 grid-cols-2 gap-y-1 text-sm">
        <dt className="text-nq-ink2">Subtotal</dt>
        <dd className="text-right">{money(invoice.subtotal)}</dd>
        <dt className="text-nq-ink2">GST</dt>
        <dd className="text-right">{money(invoice.gst)}</dd>
        <dt className="border-t border-nq-line2 pt-1 font-medium">Total (AUD)</dt>
        <dd className="border-t border-nq-line2 pt-1 text-right font-medium">{money(invoice.total)}</dd>
      </dl>
    </article>
  );
}
