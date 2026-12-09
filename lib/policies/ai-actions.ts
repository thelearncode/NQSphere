"use server";

import { fail, ok, type ActionResult } from "@/lib/action-result";
import { aiProblem, askWithSources } from "@/lib/ai/ask";
import { AI_DEPTHS, audText, isDepth, type AiDepth } from "@/lib/ai/depth";
import { runWithAiCredit } from "@/lib/ai-credit/spend";
import { AUTH } from "@/lib/auth/codes";
import { getCurrentUser, hasAuth, timeZoneOf } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { AI_RUNNING_TEXT, isAiRunning, readReviewMaterial } from "@/lib/policies/ai-read";
import { readAnswer, REVIEW_FORM, SOURCE_DOMAINS, type AiReview, type Suggestion } from "@/lib/policies/ai-review";
import { readPolicy } from "@/lib/policies/read";
import { todayIn } from "@/lib/time-zones";

// The AI review of a policy (docs/base-policies.md): who changes the policies asks for it and pays with their own AI
// credit. It only suggests: nothing in the policy changes here.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function runAiReview(input: {
  policyId: string;
  depth: AiDepth;
  ask: string;
  withNotes: boolean;
}): Promise<{ review: AiReview; warning?: string } | { error: string }> {
  const me = await getCurrentUser();
  if (!me?.service || !hasAuth(me, AUTH.GOVERNANCE_POLICIES_MANAGE) || !UUID.test(input.policyId) || !isDepth(input.depth)) {
    return { error: "You can't do this." };
  }
  const problem = aiProblem();
  if (problem) return { error: problem };
  const policy = await readPolicy(input.policyId);
  if (!policy || policy.serviceId !== me.service.id || policy.archived) return { error: "Policy not found." };

  if (await isAiRunning(me.id)) return { error: AI_RUNNING_TEXT };

  const supabase = await createClient();
  // The result is paid for, so it must have somewhere to be kept before asking.
  const table = await supabase.from("policy_ai_reviews").select("id").limit(1);
  if (table.error) return { error: "The AI review is not set up in the database yet. You have not been charged." };

  const today = todayIn(timeZoneOf(me));
  const material = await readReviewMaterial(policy, today, {
    ask: String(input.ask ?? "").trim().slice(0, 1000),
    withNotes: Boolean(input.withNotes),
  });
  if (!material.blocks.length) return { error: "There is nothing written to review yet." };

  const depth = AI_DEPTHS[input.depth];
  // A new one each time, made here: nobody can use the same one twice.
  const id = crypto.randomUUID();
  const result = await runWithAiCredit({
    requestId: id,
    feature: `${depth.label} of a policy`,
    model: depth.model,
    inputChars: material.chars,
    maxTokens: depth.maxTokens,
    web: depth.web,
    call: () =>
      askWithSources({ depth, system: material.system, prompt: material.prompt, form: REVIEW_FORM, domains: SOURCE_DOMAINS }),
  });
  if (result.error !== undefined) return { error: result.error };

  const { value, cents } = result;
  if (value.problem) {
    const why = value.problem === "refused" ? "The AI would not review this text." : "The AI did not finish the review.";
    return { error: `${why} What it used (${audText(cents)}) was taken from your credit.` };
  }
  const answer = readAnswer(value.input, material.names, material.blocks, value.urls);
  const review: AiReview = {
    id,
    depth: input.depth,
    cents,
    ...answer,
    blocked: value.blocked,
    createdByName: me.profile?.fullName ?? "",
    createdAt: new Date().toISOString(),
  };
  const saved = await supabase.rpc("policy_ai_save", {
    p_id: id,
    p_policy: policy.id,
    p_depth: review.depth,
    p_cents: review.cents,
    p_summary: review.summary,
    p_suggestions: review.suggestions,
    p_blocked: review.blocked,
  });
  if (saved.error) {
    console.error(`[policy-ai] Could not save the review: ${saved.error.message}`);
    return { review, warning: "The review could not be saved: use it before you leave this page." };
  }
  return { review };
}

/** What the person did with each suggestion, so the review opens as they left it. */
export async function saveAiMarks(reviewId: string, suggestions: Suggestion[]): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!me || !hasAuth(me, AUTH.GOVERNANCE_POLICIES_MANAGE) || !UUID.test(reviewId)) return fail("You can't do this.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("policy_ai_mark", { p_review: reviewId, p_suggestions: (suggestions ?? []).slice(0, 30) });
  return error ? fail(`Could not save: ${error.message}`) : ok("Saved.");
}
