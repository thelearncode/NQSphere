"use server";

import { refresh } from "next/cache";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { AUTH } from "@/lib/auth/codes";
import { getCurrentUser, hasAuth } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { STORAGE_STEPS, type Prices } from "./types";

// What NQSphere invoices to services (docs/base-facturacion.md). The database checks who does each thing.

const NOT_ALLOWED = "You can't do this.";
const UUID = /^[0-9a-f-]{36}$/i;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const cut = (value: unknown, max: number) => String(value ?? "").trim().slice(0, max);
const isAmount = (value: number) => Number.isFinite(value) && value >= 0 && value <= 100000;

async function canManage() {
  return hasAuth(await getCurrentUser(), AUTH.PLATFORM_BILLING_MANAGE);
}

export async function savePrices(values: Prices): Promise<ActionResult> {
  if (!(await canManage())) return fail(NOT_ALLOWED);
  const fee = Math.round(Number(values.monthlyFee) * 100) / 100;
  const gbPrice = Math.round(Number(values.extraGbPrice) * 10000) / 10000;
  const included = Math.trunc(Number(values.includedGb));
  if (!isAmount(fee) || !isAmount(gbPrice)) return fail("Write prices of 0 or more.");
  if (!(included >= 0 && included <= 10000)) return fail("Storage included: a number of GB from 0.");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("billing_settings")
    .update({
      monthly_fee: fee,
      storage_included_gb: included,
      extra_gb_price: gbPrice,
      gst_registered: Boolean(values.gstRegistered),
    })
    .eq("id", true)
    .select("id");
  if (error) return fail(`Could not save: ${error.message}`);
  if (!data.length) return fail(NOT_ALLOWED);
  refresh();
  return ok("Saved. The next invoices use these prices.");
}

/** `on`: the day it was made in the accounting system (null: not made after all). `ref`: its number there. */
export async function markInvoice(invoiceId: string, on: string | null, ref: string): Promise<ActionResult> {
  if (!(await canManage()) || !UUID.test(String(invoiceId))) return fail(NOT_ALLOWED);
  if (on !== null && !DAY.test(on)) return fail("Choose the day.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("invoice_mark", { p_invoice: invoiceId, p_on: on, p_ref: cut(ref, 60) });
  if (error) return fail(`Could not save: ${error.message}`);
  refresh();
  return ok(on ? "Marked as done." : "Marked as not done.");
}

export async function cancelInvoice(invoiceId: string): Promise<ActionResult> {
  if (!(await canManage()) || !UUID.test(String(invoiceId))) return fail(NOT_ALLOWED);
  const supabase = await createClient();
  const { error } = await supabase.rpc("invoice_decide", { p_invoice: invoiceId, p_action: "cancel" });
  if (error) return fail(`Could not save: ${error.message}`);
  refresh();
  return ok("Cancelled.");
}

/** The plan of one service. monthlyFee null: the standard one. billingFrom null: not charged. */
export async function setPlan(serviceId: string, monthlyFee: number | null, billingFrom: string | null): Promise<ActionResult> {
  if (!(await canManage()) || !UUID.test(String(serviceId))) return fail(NOT_ALLOWED);
  const fee = monthlyFee === null ? null : Math.round(Number(monthlyFee) * 100) / 100;
  if (fee !== null && !isAmount(fee)) return fail("Write a fee of 0 or more.");
  if (billingFrom !== null && !DAY.test(billingFrom)) return fail("Choose the day.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("billing_plan_set", { p_service: serviceId, p_fee: fee, p_from: billingFrom });
  if (error) return fail(`Could not save: ${error.message}`);
  refresh();
  return ok("Saved.");
}

/** The admin of a service changes its extra storage. `pricePerGb`: what they were shown; the database checks it. */
export async function setStorage(extraGb: number, pricePerGb: number): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!me?.service || !hasAuth(me, AUTH.BILLING_MANAGE)) return fail(NOT_ALLOWED);
  if (!(STORAGE_STEPS as readonly number[]).includes(extraGb)) return fail(NOT_ALLOWED);
  const supabase = await createClient();
  const { error } = await supabase.rpc("storage_set", { p_extra_gb: extraGb, p_price: Number(pricePerGb) });
  if (error) return fail(error.message);
  refresh();
  return ok("Changed.");
}
