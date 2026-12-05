import "server-only";
import { getCurrentUser } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { APPROVAL_KINDS } from "@/lib/approvals/kinds";
import { fail, ok, type ActionResult } from "@/lib/action-result";

/**
 * A module asks for an approval (from its own server action, after checking the person may ask for this record).
 * One request waits per record at a time; asking again after "Changes requested" makes a new request, so the history
 * keeps every round. Who asked and their name are filled in by the database.
 */
export async function requestApproval(input: {
  kind: string;
  recordId: string;
  title: string;
  detail?: string;
}): Promise<ActionResult> {
  const kind = APPROVAL_KINDS[input.kind];
  if (!kind) return fail(`Unknown kind of approval: ${input.kind}.`);
  const me = await getCurrentUser();
  if (!me?.service) return fail("Only people of a service can ask for an approval.");

  const supabase = await createClient();
  const { error } = await supabase.from("approval_requests").insert({
    service_id: me.service.id,
    kind: input.kind,
    record_id: input.recordId,
    title: input.title.trim(),
    detail: input.detail?.trim() || null,
    approver_code: kind.approverCode,
  });
  if (error?.code === "23505") return fail("This is already waiting for approval.");
  if (error) return fail(`Could not send it for approval: ${error.message}`);
  return ok("Sent for approval.");
}

/** The person who asked takes back a request that nobody has decided yet. */
export async function withdrawApproval(requestId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("withdraw_approval", { p_id: requestId });
  if (error) return fail(error.message);
  return ok("Request withdrawn.");
}
