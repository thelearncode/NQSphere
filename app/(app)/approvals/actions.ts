"use server";

import { refresh } from "next/cache";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import type { ApprovalDecision } from "@/lib/approvals/kinds";

const DECISIONS: ApprovalDecision[] = ["approved", "changes_requested", "rejected"];
const DONE: Record<ApprovalDecision, string> = {
  approved: "Approved.",
  changes_requested: "Changes requested.",
  rejected: "Rejected.",
};

/**
 * Decide a request from the inbox. The database checks the rest (public.decide_approval): the request is of your
 * service, you have its approval code, it is still waiting and it is not your own.
 */
export async function decideApproval(requestId: string, decision: ApprovalDecision, comment: string): Promise<ActionResult> {
  await requireAuth(AUTH.APPROVALS);
  if (!DECISIONS.includes(decision)) return fail("Choose a decision.");
  const text = comment.trim();
  if (decision !== "approved" && !text) return fail("Write a comment for the person who asked.");

  const supabase = await createClient();
  const { error } = await supabase.rpc("decide_approval", { p_id: requestId, p_decision: decision, p_comment: text });
  if (error) return fail(error.message);
  refresh();
  return ok(DONE[decision]);
}
