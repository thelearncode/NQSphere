import "server-only";
import { getCurrentUser } from "@/lib/auth/current-user";
import { createAdminClient } from "@/lib/supabase/admin";
import { usdToAud } from "./fx";
import { costUsd, maxPriceCents, priceCents, type AiModel, type AiWeb } from "./price";
import { AiCallFailed, type AiUsage } from "./usage";

// THE only door to the AI (docs/base-ai-credit.md): every feature that uses it goes through here, so nobody uses it
// without paying. 1) the most it can cost is set aside from the balance of the person logged in (the database refuses
// if there is not enough, also when several requests arrive at once); 2) the AI is called; 3) the real price is taken
// and the rest goes back. Never more than was set aside, which is the "up to" the person was shown (09/12/2026: a
// review announced as up to A$3.11 took A$6.17). What it costs over that is NQSphere's, and shows red in AI usage.

const inputOf = (u: AiUsage) => u.input_tokens + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0);

const cacheOf = (u: AiUsage) => ({ read: u.cache_read_input_tokens, write: u.cache_creation_input_tokens });

export type AiSpendResult<T> = { value: T; cents: number; error?: undefined } | { error: string };

export async function runWithAiCredit<T>(input: {
  /** A new uuid for each time the person asks: the same one is never charged twice. */
  requestId: string;
  /** What it was for, as the person reads it in their movements: "Risk assessment suggestions". */
  feature: string;
  model: AiModel;
  /** Characters of everything sent to the AI (system prompt included). */
  inputChars: number;
  /** The max_tokens of the request. */
  maxTokens: number;
  /** Only if it reads the web: what that may add, to set aside enough. */
  web?: AiWeb;
  /**
   * Calls the AI. Return as soon as it answers and read the answer afterwards: if this throws, the person is not
   * charged.
   */
  call: () => Promise<{ value: T; usage: AiUsage }>;
}): Promise<AiSpendResult<T>> {
  const me = await getCurrentUser();
  if (!me?.profile || me.profile.status !== "active") return { error: "You can't do this." };

  // The same rate sets the amount aside and the final price.
  const rate = await usdToAud();
  if (rate === null) return { error: "The AI service is not available right now. You have not been charged." };

  const admin = createAdminClient();
  const most = maxPriceCents(input.model, input.inputChars, input.maxTokens, rate, input.web);
  const held = await admin.rpc("ai_credit_hold", {
    p_user: me.id,
    p_reference: input.requestId,
    p_cents: most,
    p_feature: input.feature,
  });
  if (held.error) return { error: `Could not use your AI credit: ${held.error.message}` };
  if (held.data !== true) return { error: "You don't have enough AI credit." };

  const settle = async (cents: number, inputTokens: number, outputTokens: number) => {
    const done = await admin.rpc("ai_credit_settle", {
      p_reference: input.requestId,
      p_cents: cents,
      p_model: input.model,
      p_input_tokens: inputTokens,
      p_output_tokens: outputTokens,
    });
    // If this fails the amount set aside stays taken, so the use is never free.
    if (done.error) console.error(`[ai-credit] Could not settle ${input.requestId}: ${done.error.message}`);
    return done.error ? null : Number(done.data);
  };

  // What it cost NQSphere, kept apart: only the master sees it (Platform → AI usage).
  const keepCost = async (u: AiUsage, cut: boolean) => {
    const searches = u.server_tool_use?.web_search_requests ?? 0;
    const kept = await admin.from("ai_use_costs").insert({
      reference: input.requestId,
      cost_usd: costUsd(input.model, u.input_tokens, u.output_tokens, searches, cacheOf(u)),
      usd_to_aud: rate,
      searches,
      answered_by: u.answered_by ?? null,
      cut,
    });
    if (kept.error) console.error(`[ai-credit] Could not keep the cost of ${input.requestId}: ${kept.error.message}`);
  };

  let answer: { value: T; usage: AiUsage };
  try {
    answer = await input.call();
  } catch (error) {
    console.error(`[ai-credit] The AI call failed: ${error instanceof Error ? error.message : error}`);
    const spent = error instanceof AiCallFailed ? error.usage : null;
    await settle(0, spent ? inputOf(spent) : 0, spent?.output_tokens ?? 0);
    if (spent) await keepCost(spent, true);
    return { error: "The AI service is not available right now. You have not been charged." };
  }

  const u = answer.usage;
  const inputTokens = inputOf(u);
  const searches = u.server_tool_use?.web_search_requests ?? 0;
  const price = Math.min(most, priceCents(input.model, u.input_tokens, u.output_tokens, rate, searches, cacheOf(u)));
  const taken = await settle(price, inputTokens, u.output_tokens);
  await keepCost(u, false);
  return { value: answer.value, cents: taken ?? price };
}
