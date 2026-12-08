"use server";

import { refresh } from "next/cache";
import { getCurrentUser } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { checkSignatureImage } from "@/lib/signature/image";
import { agreedGoalsOf } from "@/lib/growth/agreement";
import { readPlan } from "@/lib/growth/read";

// The agreement of a Growth Plan (docs/base-growth-plan.md, point 4). The educator signs (a drawing) and sends it; the
// coordinator accepts with their own drawing, or sends it back with a comment. Everything that matters is done by database
// functions in one step (the signature, the agreement and the request in Approvals), which check who may: here the first
// check and the messages. The goals agreed are read here from the database, never taken from the screen.

/** The educator sends the plan, signing it. At least one goal in progress; nothing may be waiting already. */
export async function sendAgreement(planId: string, signature: string | null): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!me?.service) return fail("You can't do this.");
  const image = checkSignatureImage(signature);
  if (!image.ok) return fail(image.error);
  const plan = await readPlan(planId, me);
  if (!plan) return fail("Plan not found.");
  if (!plan.mine) return fail("Only the educator sends their plan for agreement.");
  if (plan.status !== "open") return fail("This plan is closed.");
  if (plan.agreements.some((a) => a.status === "waiting")) return fail("The plan is already waiting for agreement.");
  const goals = agreedGoalsOf(plan.goals);
  if (goals.length === 0) return fail("Add at least one goal and start it (not a draft) before you send the plan.");

  const supabase = await createClient();
  const { error } = await supabase.rpc("growth_send_agreement", {
    p_plan: planId,
    p_signature: image.image,
    p_snapshot: goals,
  });
  if (error) return fail(error.message);
  refresh();
  return ok("Plan sent to your coordinator.");
}

/**
 * The coordinator (or who manages the team) decides: accept with a drawn signature, or send it back (changes requested,
 * or rejected) with a comment for the educator.
 */
export async function decideAgreement(
  planId: string,
  decision: "approved" | "changes_requested" | "rejected",
  comment: string,
  signature: string | null,
): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!me?.service) return fail("You can't do this.");
  if (!["approved", "changes_requested", "rejected"].includes(decision)) return fail("Choose a decision.");
  const text = comment.trim();
  if (decision !== "approved" && !text) return fail("Write a comment for the educator.");
  let image: string | null = null;
  if (decision === "approved") {
    const checked = checkSignatureImage(signature);
    if (!checked.ok) return fail(checked.error);
    image = checked.image;
  }
  const plan = await readPlan(planId, me);
  if (!plan) return fail("Plan not found.");
  const waiting = plan.agreements.find((a) => a.status === "waiting");
  if (!waiting) return fail("Nothing is waiting for agreement.");
  if (!plan.canDecideAgreement) return fail("You can't decide this plan.");
  // What the coordinator signs is what the educator signed: if the goals changed since it was sent, it goes back first.
  if (decision === "approved" && plan.goalsChangedSinceAgreement) {
    return fail(
      "The goals changed after the educator sent the plan. Ask them to take it back and send it again, or request changes.",
    );
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("growth_decide_agreement", {
    p_agreement: waiting.id,
    p_decision: decision,
    p_comment: text,
    p_signature: image,
  });
  if (error) return fail(error.message);
  refresh();
  return ok(
    decision === "approved" ? "Plan agreed." : decision === "rejected" ? "Plan rejected." : "Changes requested.",
  );
}

/** The educator takes back a plan that nobody has decided yet (to change it before sending it again). */
export async function withdrawAgreement(planId: string): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!me?.service) return fail("You can't do this.");
  const plan = await readPlan(planId, me);
  if (!plan) return fail("Plan not found.");
  if (!plan.mine) return fail("Only the educator takes back their plan.");
  const waiting = plan.agreements.find((a) => a.status === "waiting");
  if (!waiting) return fail("Nothing is waiting for agreement.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("growth_withdraw_agreement", {
    p_agreement: waiting.id,
  });
  if (error) return fail(error.message);
  refresh();
  return ok("Plan taken back.");
}
