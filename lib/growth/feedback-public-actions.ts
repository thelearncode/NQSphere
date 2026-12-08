"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { checkAnswers, isEmpty } from "@/lib/forms/answers";
import { lookupFeedbackLink } from "@/lib/growth/feedback-public";

// The answer of a parent (page /feedback/<code>, no login). The answers are checked against the copy of the form of the
// round; the database row is only written if it has not been answered (one answer per link).

export async function submitFamilyFeedback(
  token: string,
  answers: unknown,
  mayNameBeSeen: boolean,
): Promise<ActionResult> {
  const found = await lookupFeedbackLink(String(token ?? ""));
  if ("problem" in found) {
    return fail(
      found.problem === "answered"
        ? "You have already answered. Thank you!"
        : "This link is not valid, or the feedback has closed.",
    );
  }
  const { requestId, serviceId, form } = found.found;
  const checked = checkAnswers(form, answers, {}, serviceId);
  if (!checked.ok) return fail(checked.error);
  if (Object.values(checked.answers).every((v) => isEmpty(v))) return fail("Answer at least one question.");
  const { data, error } = await createAdminClient()
    .from("growth_feedback_requests")
    .update({ answers: checked.answers, answered_at: new Date().toISOString(), may_see_name: mayNameBeSeen === true })
    .eq("id", requestId)
    .is("answered_at", null)
    .select("id");
  if (error) return fail("Your answers could not be saved. Please try again.");
  if (!data?.length) return fail("You have already answered. Thank you!");
  return ok("Thank you! Your answers were sent.");
}
