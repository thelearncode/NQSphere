"use server";

import { refresh } from "next/cache";
import { getCurrentUser } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { isDateFormat } from "@/lib/date-format";

/**
 * A person changes their own name, phone and date format. Through public.update_my_profile: it only touches those
 * columns of their own row (nobody can change their own service, status or roles this way).
 */
export async function updateMyProfile(input: { fullName: string; phone: string; dateFormat: string }): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!me?.profile) return fail("Your account is not set up yet.");
  const fullName = input.fullName.trim().replace(/\s+/g, " ");
  if (!fullName) return fail("Enter your full name.");
  if (!isDateFormat(input.dateFormat)) return fail("Choose a date format.");

  const supabase = await createClient();
  const { error } = await supabase.rpc("update_my_profile", {
    p_full_name: fullName,
    p_phone: input.phone.trim(),
    p_date_format: input.dateFormat,
  });
  if (error) return fail(`Could not save: ${error.message}`);
  refresh();
  return ok("Saved.");
}
