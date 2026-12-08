import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { BillingSettings, Invoice, InvoiceStatus } from "./types";

// RLS decides: NQSphere sees every invoice, the admin of a service sees theirs.

type Row = {
  id: string;
  number: string;
  status: InvoiceStatus;
  course_id: string | null;
  issue_date: string;
  due_date: string;
  paid_on: string | null;
  description: string;
  subtotal: number;
  gst: number;
  total: number;
  seller: Record<string, unknown>;
  customer: Record<string, unknown>;
};

const COLUMNS = "id, number, status, course_id, issue_date, due_date, paid_on, description, subtotal, gst, total, seller, customer";
const text = (value: unknown) => (typeof value === "string" ? value : "");

const toInvoice = (r: Row): Invoice => ({
  id: r.id,
  number: r.number,
  status: r.status,
  courseId: r.course_id,
  issueDate: r.issue_date,
  dueDate: r.due_date,
  paidOn: r.paid_on,
  description: r.description,
  subtotal: Number(r.subtotal),
  gst: Number(r.gst),
  total: Number(r.total),
  seller: {
    businessName: text(r.seller.business_name),
    abn: text(r.seller.abn),
    address: text(r.seller.address),
    email: text(r.seller.email),
    paymentDetails: text(r.seller.payment_details),
    gstRegistered: r.seller.gst_registered === true,
  },
  customer: {
    name: text(r.customer.name),
    legalName: text(r.customer.legal_name),
    abn: text(r.customer.abn),
    address: text(r.customer.address),
    email: text(r.customer.email),
  },
});

/** Newest first. `serviceId`: only the ones of that service. Empty before the SQL of the invoices. */
export async function readInvoices(serviceId?: string): Promise<Invoice[]> {
  const supabase = await createClient();
  let query = supabase.from("invoices").select(COLUMNS).order("created_at", { ascending: false });
  if (serviceId) query = query.eq("service_id", serviceId);
  const { data, error } = await query;
  if (error) {
    console.error("Could not read the invoices:", error.message);
    return [];
  }
  return ((data ?? []) as Row[]).map(toInvoice);
}

export async function readInvoice(id: string): Promise<Invoice | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("invoices").select(COLUMNS).eq("id", id).maybeSingle();
  return data ? toInvoice(data as Row) : null;
}

/** Only NQSphere reads them. null: not allowed, or the SQL of the invoices has not been run. */
export async function readBillingSettings(): Promise<BillingSettings | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("billing_settings")
    .select("business_name, abn, address, email, payment_details, gst_registered, payment_days, prefix")
    .maybeSingle();
  if (error || !data) return null;
  return {
    businessName: data.business_name,
    abn: data.abn,
    address: data.address,
    email: data.email,
    paymentDetails: data.payment_details,
    gstRegistered: data.gst_registered,
    paymentDays: data.payment_days,
    prefix: data.prefix,
  };
}
