import "server-only";
import { createClient } from "@/lib/supabase/server";
import { blocksOf } from "@/lib/policies/ai-places";
import { REVIEW_FORM, reviewPrompt, stillCounts, systemPrompt, type AiReview, type Suggestion } from "@/lib/policies/ai-review";
import { readNotes, readParts, readSections, type PolicyWithVersions } from "@/lib/policies/read";
import { sectionsToEdit, standingOf } from "@/lib/policies/types";
import { EMPTY_DOC } from "@/lib/rich-text/doc";

/** What the AI will read of a policy: its draft if there is one, otherwise the last published, and its pending notes. */
export async function readReviewMaterial(policy: PolicyWithVersions, today: string, options: { ask: string; withNotes: boolean }) {
  const supabase = await createClient();
  const { draft, latest } = standingOf(policy.versions, today);
  const from = draft ?? latest;
  const [sections, parts, notes, service] = await Promise.all([
    readSections(policy.serviceId),
    readParts(from ? [from.id] : []),
    readNotes({ policyId: policy.id }),
    supabase.from("services").select("state").eq("id", policy.serviceId).maybeSingle(),
  ]);
  const boxes = sectionsToEdit(policy.kind, sections, (from && parts.get(from.id)) || []);
  const names = boxes.map((b) => b.t);
  const blocks = blocksOf(boxes.map((b) => b.d ?? EMPTY_DOC));
  const pending = notes.filter((n) => n.status === "pending").map((n) => n.note);
  const system = systemPrompt(String(service.data?.state ?? "").trim(), today);
  const prompt = reviewPrompt({
    title: from?.title ?? policy.title,
    sections: names,
    blocks,
    notes: options.withNotes ? pending : [],
    ask: options.ask,
  });
  return {
    from,
    boxes,
    names,
    blocks,
    noteCount: pending.length,
    system,
    prompt,
    /** Everything sent, to know the most it can cost. */
    chars: system.length + prompt.length + JSON.stringify(REVIEW_FORM).length,
  };
}

export const AI_RUNNING_TEXT = "An AI review of yours is still running. Wait a few minutes and open this page again.";

/** Has this person a use of the AI going on? So nobody pays twice for leaving and starting again. */
export async function isAiRunning(userId: string): Promise<boolean> {
  const supabase = await createClient();
  // Older than this it was cut and will not finish.
  const since = new Date(Date.now() - 6 * 60_000).toISOString();
  const { data } = await supabase
    .from("ai_credit_movements")
    .select("id")
    .eq("user_id", userId)
    .eq("pending", true)
    .gte("created_at", since)
    .limit(1);
  return Boolean(data?.length);
}

/** The last AI review of every policy of a service that has one, for the list. */
export async function readLastReviews(serviceId: string): Promise<Map<string, { createdAt: string; suggestions: Suggestion[] }>> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("policy_ai_reviews")
    .select("policy_id, suggestions, created_at")
    .eq("service_id", serviceId)
    .order("created_at", { ascending: false });
  const last = new Map<string, { createdAt: string; suggestions: Suggestion[] }>();
  if (error) console.error(`[policy-ai] Could not read the reviews: ${error.message}`);
  for (const r of data ?? []) {
    if (!last.has(r.policy_id)) last.set(r.policy_id, { createdAt: r.created_at, suggestions: Array.isArray(r.suggestions) ? r.suggestions : [] });
  }
  return last;
}

/**
 * The last AI review of a policy; `ready` false while the table is not in the database. One made before the last
 * publication was of another text and is not given: the button and its screen start afresh (Irene, 09/12/2026).
 */
export async function readLatestReview(policyId: string, publishedAt: string | null): Promise<{ ready: boolean; review: AiReview | null }> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("policy_ai_reviews")
    .select("id, depth, cents, summary, suggestions, blocked, created_by_name, created_at")
    .eq("policy_id", policyId)
    .order("created_at", { ascending: false })
    .limit(1);
  if (error) {
    console.error(`[policy-ai] Could not read the reviews: ${error.message}`);
    return { ready: false, review: null };
  }
  const r = data[0] && stillCounts(data[0].created_at, publishedAt) ? data[0] : null;
  return {
    ready: true,
    review: r
      ? {
          id: r.id,
          depth: r.depth,
          cents: r.cents,
          summary: r.summary,
          suggestions: Array.isArray(r.suggestions) ? r.suggestions : [],
          blocked: Array.isArray(r.blocked) ? r.blocked : [],
          createdByName: r.created_by_name,
          createdAt: r.created_at,
        }
      : null,
  };
}
