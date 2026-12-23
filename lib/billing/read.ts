import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Invoice, InvoiceLine, InvoiceStatus, MyPlan, Prices, ServicePlan } from "./types";

// RLS decides: NQSphere sees everything to invoice, the admin of a service sees what is charged to theirs.

type Row = Record<string, unknown>;

const text = (value: unknown) => (typeof value === "string" ? value : "");
const day = (value: unknown) => (typeof value === "string" && value ? value : null);

const toInvoice = (r: Row): Invoice => {
  const customer = (r.customer ?? {}) as Row;
  return {
    id: text(r.id),
    number: text(r.number),
    status: r.status as InvoiceStatus,
    kind: r.kind === "monthly" ? "monthly" : "course",
    courseId: day(r.course_id),
    issueDate: text(r.issue_date),
    description: text(r.description),
    lines: Array.isArray(r.lines)
      ? (r.lines as Row[]).map((l) => ({
          type: l.type as InvoiceLine["type"],
          month: text(l.month),
          label: text(l.label),
          amount: Number(l.amount),
        }))
      : [],
    subtotal: Number(r.subtotal),
    gst: Number(r.gst),
    total: Number(r.total),
    customer: {
      name: text(customer.name),
      legalName: text(customer.legal_name),
      abn: text(customer.abn),
      address: text(customer.address),
      email: text(customer.email),
    },
    // Before the SQL of 23/12/2026 there is no invoiced_on: what was marked as paid counts.
    invoicedOn: day(r.invoiced_on) ?? (r.status === "paid" ? day(r.paid_on) : null),
    invoicedRef: text(r.invoiced_ref),
  };
};

/** Newest first. `serviceId`: only the ones of that service. Empty before the SQL of the invoices. */
export async function readInvoices(serviceId?: string): Promise<Invoice[]> {
  const supabase = await createClient();
  let query = supabase.from("invoices").select("*").order("created_at", { ascending: false });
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
  const { data } = await supabase.from("invoices").select("*").eq("id", id).maybeSingle();
  return data ? toInvoice(data as Row) : null;
}

/**
 * Makes what is due and was not made yet (monthly fees and extra storage). It is safe to call at any time: nothing is
 * made twice. The database also does it every day (pg_cron). Nothing happens before its SQL.
 */
export async function prepareInvoices(): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("billing_prepare");
  if (error) console.error("Could not prepare the invoices:", error.message);
}

/** Only NQSphere reads them. null: not allowed, or the SQL of the monthly billing has not been run. */
export async function readPrices(): Promise<Prices | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("billing_settings")
    .select("gst_registered, monthly_fee, storage_included_gb, extra_gb_price")
    .maybeSingle();
  if (error || !data) return null;
  return {
    monthlyFee: Number(data.monthly_fee),
    includedGb: Number(data.storage_included_gb),
    extraGbPrice: Number(data.extra_gb_price),
    gstRegistered: data.gst_registered === true,
  };
}

/** For NQSphere: every service with its plan. null: not allowed, or before the SQL. */
export async function readPlans(): Promise<ServicePlan[] | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("billing_plans");
  if (error) return null;
  return ((data ?? []) as Row[]).map((r) => ({
    serviceId: text(r.service_id),
    name: text(r.name),
    active: r.active === true,
    monthlyFee: r.monthly_fee === null ? null : Number(r.monthly_fee),
    billingFrom: day(r.billing_from),
    extraGb: Number(r.extra_gb),
  }));
}

/** For the admin of a service: their own plan. null: not allowed, or before the SQL. */
export async function readMyPlan(): Promise<MyPlan | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("billing_my_plan");
  const r = (data as Row[] | null)?.[0];
  if (error || !r) return null;
  return {
    monthlyFee: Number(r.monthly_fee),
    billingFrom: day(r.billing_from),
    includedGb: Number(r.included_gb),
    extraGb: Number(r.extra_gb),
    pricePerGb: Number(r.price_per_gb),
    newPricePerGb: Number(r.new_price_per_gb),
    gst: r.gst === true,
  };
}
