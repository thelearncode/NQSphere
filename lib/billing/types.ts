// The invoices of NQSphere to services (docs/base-cursos.md, "Comprar un curso"). The database makes them when a service
// buys, with a copy of both sides: an invoice never changes when the details change later. Today only courses are sold;
// the modules will use the same table.

export type InvoiceStatus = "issued" | "paid" | "void";

export type Invoice = {
  id: string;
  number: string;
  status: InvoiceStatus;
  courseId: string | null;
  issueDate: string;
  dueDate: string;
  paidOn: string | null;
  description: string;
  subtotal: number;
  gst: number;
  total: number;
  seller: { businessName: string; abn: string; address: string; email: string; paymentDetails: string; gstRegistered: boolean };
  /** `name`: how the service is called in the app; `legalName` and `abn`: from its record, if written. */
  customer: { name: string; legalName: string; abn: string; address: string; email: string };
};

/** An ABN has 11 digits, with or without spaces. */
export const isAbn = (value: string) => /^\d{11}$/.test(value.replace(/\s/g, ""));

/** What the screen says of it. */
export function invoiceState(invoice: { status: InvoiceStatus; dueDate: string }, today: string) {
  if (invoice.status === "paid") return { label: "Paid", tone: "ok" } as const;
  if (invoice.status === "void") return { label: "Cancelled", tone: "neutral" } as const;
  return invoice.dueDate < today ? ({ label: "Overdue", tone: "bad" } as const) : ({ label: "To pay", tone: "warn" } as const);
}

/** The details NQSphere puts on its invoices. */
export type BillingSettings = {
  businessName: string;
  abn: string;
  address: string;
  email: string;
  paymentDetails: string;
  gstRegistered: boolean;
  paymentDays: number;
  prefix: string;
};

/** Without these an invoice is no good, so nothing with a price can be bought (the database checks the same). */
export const canInvoice = (s: Pick<BillingSettings, "businessName" | "abn">) => Boolean(s.businessName.trim() && s.abn.trim());
