import "server-only";
import { getCurrentUser } from "@/lib/auth/current-user";
import { createAdminClient } from "@/lib/supabase/admin";
import { maxPriceCents, priceCents, type AiModel } from "./price";

// THE only door to the AI (docs/base-ai-credit.md): every feature that uses it goes through here, so nobody uses it
// without paying. 1) the most it can cost is set aside from the balance of the person logged in (the database refuses
// if there is not enough, also when several requests arrive at once); 2) the AI is called; 3) the real price is taken
// and the rest goes back.

/** The `usage` of an Anthropic answer. */
export type AiUsage = {
  input_tokens: number;
  output_tokens: number;
  cache_creation_input_tokens?: number | null;
  cache_read_input_tokens?: number | null;
};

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
  /**
   * Calls the AI. Return as soon as it answers and read the answer afterwards: if this throws, the person is not
   * charged.
   */
  call: () => Promise<{ value: T; usage: AiUsage }>;
}): Promise<AiSpendResult<T>> {
  const me = await getCurrentUser();
  if (!me?.profile || me.profile.status !== "active") return { error: "You can't do this." };

  const admin = createAdminClient();
  const held = await admin.rpc("ai_credit_hold", {
    p_user: me.id,
    p_reference: input.requestId,
    p_cents: maxPriceCents(input.model, input.inputChars, input.maxTokens),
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

  let answer: { value: T; usage: AiUsage };
  try {
    answer = await input.call();
  } catch (error) {
    console.error(`[ai-credit] The AI call failed: ${error instanceof Error ? error.message : error}`);
    await settle(0, 0, 0);
    return { error: "The AI service is not available right now. You have not been charged." };
  }

  const u = answer.usage;
  const inputTokens = u.input_tokens + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0);
  const price = priceCents(input.model, inputTokens, u.output_tokens);
  const taken = await settle(price, inputTokens, u.output_tokens);
  return { value: answer.value, cents: taken ?? price };
}
