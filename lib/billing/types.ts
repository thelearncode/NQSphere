// What NQSphere has to invoice to services (docs/base-facturacion.md). NQSphere sends nothing: each row is what
// Irene creates in her accounting system, and she marks it done with the day (Irene, 23/12/2026). The database makes
// them: a course when it is bought, and the monthly fee and extra storage once a month.

export type InvoiceStatus = "issued" | "paid" | "void";

export type InvoiceLine = { type: "fee" | "storage"; month: string; label: string; amount: number };

export type Invoice = {
  id: string;
  /** Our reference. The number of the real invoice is the one of the accounting system (invoicedRef). */
  number: string;
  status: InvoiceStatus;
  kind: "course" | "monthly";
  courseId: string | null;
  issueDate: string;
  description: string;
  lines: InvoiceLine[];
  subtotal: number;
  gst: number;
  total: number;
  /** `name`: how the service is called in the app; `legalName` and `abn`: from its record, if written. */
  customer: { name: string; legalName: string; abn: string; address: string; email: string };
  /** The day it was made in the accounting system. null: not yet. */
  invoicedOn: string | null;
  invoicedRef: string;
};

/** An ABN has 11 digits, with or without spaces. */
export const isAbn = (value: string) => /^\d{11}$/.test(value.replace(/\s/g, ""));

/** What the screen says of it. */
export function invoiceState(invoice: { status: InvoiceStatus; invoicedOn: string | null }) {
  if (invoice.status === "void") return { label: "Cancelled", tone: "neutral" } as const;
  return invoice.invoicedOn
    ? ({ label: "Invoiced", tone: "ok" } as const)
    : ({ label: "To invoice", tone: "warn" } as const);
}

/** The prices of NQSphere, without GST. */
export type Prices = { monthlyFee: number; includedGb: number; extraGbPrice: number; gstRegistered: boolean };

/** The plan of one service, for NQSphere. monthlyFee null: the standard one. billingFrom null: not charged yet. */
export type ServicePlan = {
  serviceId: string;
  name: string;
  active: boolean;
  monthlyFee: number | null;
  billingFrom: string | null;
  extraGb: number;
};

/** The plan of the service of who is looking (its admin). pricePerGb: the one agreed for what it has now. */
export type MyPlan = {
  monthlyFee: number;
  billingFrom: string | null;
  includedGb: number;
  extraGb: number;
  pricePerGb: number;
  newPricePerGb: number;
  gst: boolean;
};

/** The extra storage a service can have, in GB. */
export const STORAGE_STEPS = [0, 10, 50, 100] as const;
