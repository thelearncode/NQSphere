// What a use of AI costs the person (docs/base-ai-credit.md). Pure: no server or browser imports, so the screen can
// show the same figure the server takes. Money is whole cents of Australian dollar.

/**
 * Irene, 09/12/2026: not to make money with the AI, only not to lose it. The person pays 30% more than it costs, which
 * covers the GST, the card and bank fees and the odd use that fails.
 */
export const AI_PRICE_MULTIPLIER = 1.3;

/** The GST inside what the person pays (one eleventh). Whether NQSphere charges GST is still to be confirmed. */
export const gstInCents = (chargedCents: number) => chargedCents / 11;

/** USD per million tokens, from Anthropic's price list (checked 09/12/2026). A new model is added here first. */
export const AI_MODELS = {
  "claude-sonnet-5-5": { input: 2, output: 10, cacheRead: 0.1 },
  "claude-opus-5-5": { input: 4, output: 20, cacheRead: 0.2 },
} as const;

/** Writing text to Anthropic's cache costs this many times the input price. */
const CACHE_WRITE = 1.25;

/** The tokens Anthropic kept in its cache: they have their own prices. */
export type AiCache = { read?: number | null; write?: number | null };

export type AiModel = keyof typeof AI_MODELS;

/** USD of each web search, on top of the tokens it brings (US$10 per 1,000, checked 09/12/2026). */
export const AI_SEARCH_USD = 0.01;

/** What a use that reads the web may add: how many searches, and the tokens those pages bring. */
export type AiWeb = { searches: number; inputTokens: number };

const count = (tokens: number) => (Number.isFinite(tokens) && tokens > 0 ? Math.ceil(tokens) : 0);

/** What Anthropic charges NQSphere for a use, in US dollars. `inputTokens` are the ones not in the cache. */
export function costUsd(model: AiModel, inputTokens: number, outputTokens: number, searches = 0, cache: AiCache = {}): number {
  const price = AI_MODELS[model];
  // Tokens × USD per million = millionths of a dollar.
  const micros =
    count(inputTokens) * price.input +
    count(cache.write ?? 0) * price.input * CACHE_WRITE +
    count(cache.read ?? 0) * price.cacheRead +
    count(outputTokens) * price.output;
  return micros / 1_000_000 + count(searches) * AI_SEARCH_USD;
}

/**
 * The price of a use, in cents, always rounded up: any use of the AI costs at least 1 cent. usdToAud is the rate of
 * the day (./fx.ts).
 */
export function priceCents(
  model: AiModel,
  inputTokens: number,
  outputTokens: number,
  usdToAud: number,
  searches = 0,
  cache: AiCache = {},
): number {
  const cents = costUsd(model, inputTokens, outputTokens, searches, cache) * usdToAud * AI_PRICE_MULTIPLIER * 100;
  // The tiny subtraction stops a floating point leftover (3.0000000000000004) adding a whole cent.
  return Math.max(0, Math.ceil(cents - 1e-9));
}

/**
 * The most a use can cost, before calling the AI: what is set aside from the balance. Input is counted high (2
 * characters per token; real English is about 4) and output is the max_tokens of the request.
 */
export const maxPriceCents = (model: AiModel, inputChars: number, maxTokens: number, usdToAud: number, web?: AiWeb) =>
  priceCents(model, count(inputChars) / 2 + count(web?.inputTokens ?? 0), maxTokens, usdToAud, web?.searches ?? 0);
