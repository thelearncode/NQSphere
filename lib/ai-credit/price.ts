// What a use of AI costs the person (docs/base-ai-credit.md). Pure: no server or browser imports, so the screen can
// show the same figure the server takes. Money is whole cents of Australian dollar.

/** Irene, 09/12/2026: the person pays double what the AI costs. */
export const AI_PRICE_MULTIPLIER = 2;

/** Fixed and on the high side on purpose: no call to an exchange service, and a weaker dollar does not cost Irene. */
export const AI_USD_TO_AUD = 1.65;

/** USD per million tokens, from Anthropic's price list (checked 09/12/2026). A new model is added here first. */
export const AI_MODELS = {
  "claude-sonnet-5-5": { input: 2, output: 10 },
  "claude-opus-5-5": { input: 4, output: 20 },
} as const;

export type AiModel = keyof typeof AI_MODELS;

const count = (tokens: number) => (Number.isFinite(tokens) && tokens > 0 ? Math.ceil(tokens) : 0);

/** The price of a use, in cents, always rounded up: any use of the AI costs at least 1 cent. */
export function priceCents(model: AiModel, inputTokens: number, outputTokens: number): number {
  const price = AI_MODELS[model];
  // Tokens × USD per million = millionths of a dollar.
  const usdMicros = count(inputTokens) * price.input + count(outputTokens) * price.output;
  // The tiny subtraction stops a floating point leftover (3.0000000000000004) adding a whole cent.
  return Math.max(0, Math.ceil((usdMicros * AI_USD_TO_AUD * AI_PRICE_MULTIPLIER) / 10_000 - 1e-9));
}

/**
 * The most a use can cost, before calling the AI: what is set aside from the balance. Input is counted high (2
 * characters per token; real English is about 4) and output is the max_tokens of the request.
 */
export const maxPriceCents = (model: AiModel, inputChars: number, maxTokens: number) =>
  priceCents(model, count(inputChars) / 2, maxTokens);
