import { money } from "@/lib/billing/money";
import type { Invoice } from "@/lib/billing/types";

// An invoice as a page, to look at and to print or save as PDF.

export function InvoiceSheet({ invoice, issued, due, paid }: { invoice: Invoice; issued: string; due: string; paid: string | null }) {
  const { seller, customer } = invoice;
  const line = (value: string) => value && <p className="whitespace-pre-line">{value}</p>;
  return (
    <article className="mx-auto max-w-[800px] rounded-[14px] border border-nq-line bg-white p-8 print:max-w-none print:border-0 print:p-0 sm:p-12">
      <header className="flex flex-wrap items-start justify-between gap-6">
        <div className="text-[13px] text-nq-ink2">
          <p className="text-base font-medium text-nq-ink">{seller.businessName}</p>
          {seller.abn && <p>ABN {seller.abn}</p>}
          {line(seller.address)}
          {line(seller.email)}
        </div>
        <div className="text-right text-[13px] text-nq-ink2">
          <h1 className="text-2xl font-medium text-nq-ink">{seller.gstRegistered ? "Tax invoice" : "Invoice"}</h1>
          <p>{invoice.number}</p>
          <p>Date: {issued}</p>
          <p>Pay by: {due}</p>
          {invoice.status === "paid" && <p className="font-medium text-nq-ok">Paid{paid ? ` on ${paid}` : ""}</p>}
          {invoice.status === "void" && <p className="font-medium text-nq-bad">Cancelled</p>}
        </div>
      </header>

      <section className="mt-8 text-[13px] text-nq-ink2">
        <p className="text-nq-ink3">Bill to</p>
        <p className="font-medium text-nq-ink">{customer.legalName || customer.name}</p>
        {customer.legalName && customer.legalName !== customer.name && <p>{customer.name}</p>}
        {customer.abn && <p>ABN {customer.abn}</p>}
        {line(customer.address)}
        {line(customer.email)}
      </section>

      <table className="mt-8 w-full text-sm">
        <thead>
          <tr className="border-b border-nq-line2 text-left text-[13px] text-nq-ink3">
            <th className="py-2 font-normal">Description</th>
            <th className="py-2 text-right font-normal">Amount</th>
          </tr>
        </thead>
        <tbody>
          <tr className="border-b border-nq-line">
            <td className="py-3">{invoice.description}</td>
            <td className="py-3 text-right">{money(invoice.subtotal)}</td>
          </tr>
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

      {seller.paymentDetails && (
        <section className="mt-10 text-[13px]">
          <p className="text-nq-ink3">How to pay</p>
          <p className="whitespace-pre-line">{seller.paymentDetails}</p>
          <p className="text-nq-ink2">Write {invoice.number} as the reference.</p>
        </section>
      )}
    </article>
  );
}
