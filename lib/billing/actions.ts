"use server";

import { refresh } from "next/cache";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { AUTH } from "@/lib/auth/codes";
import { getCurrentUser, hasAuth } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { isAbn, type BillingSettings } from "./types";

// The invoices, for NQSphere (docs/base-cursos.md, "Comprar un curso"). The database checks who does each thing.

const NOT_ALLOWED = "You can't do this.";
const cut = (value: unknown, max: number) => String(value ?? "").trim().slice(0, max);

export async function saveBillingSettings(values: BillingSettings): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!hasAuth(me, AUTH.PLATFORM_BILLING_MANAGE)) return fail(NOT_ALLOWED);
  const abn = cut(values.abn, 20);
  if (abn && !isAbn(abn)) return fail("An ABN has 11 digits.");
  const days = Math.trunc(Number(values.paymentDays));
  if (!(days >= 0 && days <= 120)) return fail("Days to pay: a number from 0 to 120.");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("billing_settings")
    .update({
      business_name: cut(values.businessName, 200),
      abn,
      address: cut(values.address, 300),
      email: cut(values.email, 200),
      payment_details: cut(values.paymentDetails, 600),
      gst_registered: Boolean(values.gstRegistered),
      payment_days: days,
      prefix: cut(values.prefix, 10),
    })
    .eq("id", true)
    .select("id");
  if (error) return fail(`Could not save: ${error.message}`);
  if (!data.length) return fail(NOT_ALLOWED);
  refresh();
  return ok("Saved. The next invoices carry these details.");
}

const DONE = {
  paid: "Marked as paid.",
  unpaid: "Marked as not paid.",
  cancel: "Cancelled. The service no longer has the course.",
};

export async function decideInvoice(invoiceId: string, what: "paid" | "unpaid" | "cancel"): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!hasAuth(me, AUTH.PLATFORM_BILLING_MANAGE) || !Object.hasOwn(DONE, what)) return fail(NOT_ALLOWED);
  const supabase = await createClient();
  const { error } = await supabase.rpc("invoice_decide", { p_invoice: invoiceId, p_action: what });
  if (error) return fail(`Could not save: ${error.message}`);
  refresh();
  return ok(DONE[what]);
}
