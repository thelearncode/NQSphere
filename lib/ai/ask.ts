import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { AiCallFailed, type AiUsage } from "@/lib/ai-credit/usage";
import { AI_MAX_SECONDS, type AiDepthDef } from "@/lib/ai/depth";

// One question to the AI that reads the web and answers by filling a form (a tool). Common piece: every feature with
// sources uses it, inside runWithAiCredit (lib/ai-credit/spend.ts), which is what charges the person.

export type AiForm = { name: string; description: string; schema: { type: "object"; [key: string]: unknown } };

export type AiAnswer = {
  /** What the AI filled in the form; null if it could not (see `problem`). */
  input: unknown;
  problem: "refused" | "unfinished" | null;
  /** Every address the AI really got from the web: a source that is not here was not read. */
  urls: string[];
  /** Sources it was not allowed to read. */
  blocked: string[];
};

/** Why the AI cannot be used at all, or null. */
export const aiProblem = () => (process.env.ANTHROPIC_API_KEY?.trim() ? null : "The AI is not set up yet (ANTHROPIC_API_KEY).");

function addUrls(value: unknown, into: Set<string>, depth = 0) {
  if (depth > 8 || !value || typeof value !== "object") return;
  if (Array.isArray(value)) return value.forEach((v) => addUrls(v, into, depth + 1));
  for (const [key, v] of Object.entries(value)) {
    if (key === "url" && typeof v === "string") into.add(v);
    else addUrls(v, into, depth + 1);
  }
}

// The most one question may take. It is under the time limit of the page that asks (maxDuration): if the server cut the
// page first, what was set aside from the person's credit would never be given back.
const DEADLINE_MS = AI_MAX_SECONDS * 1000;

/** Throws when the AI cannot be reached or takes too long: nothing is charged then. */
export async function askWithSources(input: {
  depth: AiDepthDef;
  system: string;
  prompt: string;
  form: AiForm;
  /** Only these sites are searched and opened. */
  domains: string[];
}): Promise<{ value: AiAnswer; usage: AiUsage }> {
  const client = new Anthropic({ timeout: DEADLINE_MS, maxRetries: 1 });
  const signal = AbortSignal.timeout(DEADLINE_MS);
  const { depth, form } = input;
  let domains = input.domains;
  const blocked: string[] = [];

  // The cached tokens are kept apart: Anthropic charges them differently.
  const usage = { input_tokens: 0, cache_write: 0, cache_read: 0, output_tokens: 0, searches: 0 };
  const urls = new Set<string>();
  const messages: Anthropic.Beta.BetaMessageParam[] = [{ role: "user", content: input.prompt }];

  // The answer being received, to know what was used if it is cut half way.
  let receiving: Anthropic.Beta.BetaMessage | undefined;
  const call = () => {
    receiving = undefined;
    const stream = client.beta.messages
      .stream(
        {
        model: depth.model,
        max_tokens: depth.maxTokens,
        // If the model declines, the API tries another one in the same request.
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort: depth.effort },
        system: input.system,
        messages,
        tools: [
          { type: "web_search_20260209", name: "web_search", max_uses: depth.searches, allowed_domains: domains },
          { type: "web_fetch_20260209", name: "web_fetch", max_uses: depth.fetches, allowed_domains: domains, max_content_tokens: 30000 },
          { name: form.name, description: form.description, input_schema: form.schema, strict: true },
        ],
        },
        { signal },
      );
    stream.on("streamEvent", (_event, snapshot) => {
      receiving = snapshot;
    });
    return stream.finalMessage();
  };

  const add = (u: Anthropic.Beta.BetaMessage["usage"]) => {
    usage.input_tokens += u.input_tokens;
    usage.cache_write += u.cache_creation_input_tokens ?? 0;
    usage.cache_read += u.cache_read_input_tokens ?? 0;
    usage.output_tokens += u.output_tokens;
    usage.searches += u.server_tool_use?.web_search_requests ?? 0;
  };
  const total = (answeredBy?: string): AiUsage => ({
    input_tokens: usage.input_tokens,
    cache_creation_input_tokens: usage.cache_write,
    cache_read_input_tokens: usage.cache_read,
    output_tokens: usage.output_tokens,
    server_tool_use: { web_search_requests: usage.searches },
    answered_by: answeredBy,
  });

  let asked = false;
  for (let turn = 0; turn < 5; turn++) {
    let message: Awaited<ReturnType<typeof call>>;
    try {
      try {
        message = await call();
      } catch (error) {
        // A site that does not let the AI in is refused by name: go on without it and say so.
        const refused = error instanceof Anthropic.BadRequestError ? domains.filter((d) => error.message.includes(d)) : [];
        if (turn || blocked.length || !refused.length || refused.length === domains.length) throw error;
        blocked.push(...refused);
        domains = domains.filter((d) => !refused.includes(d));
        message = await call();
      }
    } catch (error) {
      // Nothing had started: nothing was spent.
      if (!receiving && !usage.input_tokens) throw error;
      if (receiving) add(receiving.usage);
      throw new AiCallFailed(error instanceof Error ? error.message : String(error), total(receiving?.model));
    }
    add(message.usage);
    addUrls(message.content, urls);

    const done = (answer: Pick<AiAnswer, "input" | "problem">) => ({
      value: { ...answer, urls: [...urls], blocked },
      usage: total(message.model),
    });

    if (message.stop_reason === "refusal") return done({ input: null, problem: "refused" });
    // Cut short: what was filled in may be half written, so it is not used.
    if (message.stop_reason === "max_tokens") return done({ input: null, problem: "unfinished" });
    const filled = message.content.find((b) => b.type === "tool_use" && b.name === form.name);
    if (filled && filled.type === "tool_use") return done({ input: filled.input, problem: null });

    messages.push({ role: "assistant", content: message.content as Anthropic.Beta.BetaContentBlockParam[] });
    // "pause_turn": it is still searching and goes on by itself. Otherwise, remind it once to fill the form.
    if (message.stop_reason !== "pause_turn") {
      if (asked) return done({ input: null, problem: "unfinished" });
      asked = true;
      messages.push({ role: "user", content: `Now answer by calling ${form.name}.` });
    }
    if (turn === 4) return done({ input: null, problem: "unfinished" });
  }
  throw new Error("The AI did not answer.");
}
