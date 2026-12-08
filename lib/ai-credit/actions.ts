"use server";

import { refresh } from "next/cache";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { AUTH } from "@/lib/auth/codes";
import { getCurrentUser, hasAuth } from "@/lib/auth/current-user";
import { createAdminClient } from "@/lib/supabase/admin";

// Until people can pay by card, NQSphere adds the credit by hand (Irene, 09/12/2026; docs/base-ai-credit.md). A
// negative amount takes credit away, to correct a mistake. The card payment will call the same database function.

const MAX_CENTS = 100_000; // $1,000 at a time: a typing mistake stops here.

export async function addAiCredit(input: {
  userId: string;
  amount: string;
  note: string;
  /** A new uuid each time the window opens: pressing twice adds once. */
  reference: string;
}): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!me || !hasAuth(me, AUTH.PLATFORM_BILLING_MANAGE)) return fail("You can't do this.");
  const text = input.amount.trim();
  if (!/^-?\d+(\.\d{1,2})?$/.test(text)) return fail("Enter an amount, for example 10 or 10.50.");
  const cents = Math.round(Number(text) * 100);
  if (cents === 0 || Math.abs(cents) > MAX_CENTS) return fail("The amount must be up to $1,000 and not zero.");

  const { error } = await createAdminClient().rpc("ai_credit_add", {
    p_user: input.userId,
    p_cents: cents,
    p_note: input.note.trim().slice(0, 200),
    p_by: me.id,
    p_reference: input.reference,
  });
  if (error) return fail(`Could not save: ${error.message}`);
  refresh();
  return ok(cents > 0 ? "Credit added." : "Credit removed.");
}
