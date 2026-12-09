// The two ways of asking the AI, for every screen that uses it (Irene, 09/12/2026: two options with names people
// understand, never the names of the models). Pure: the screen and the server read the same figures.

import type { AiModel, AiWeb } from "@/lib/ai-credit/price";

export type AiDepth = "standard" | "deep";

export type AiDepthDef = {
  label: string;
  about: string;
  model: AiModel;
  effort: "medium" | "high";
  maxTokens: number;
  /** At most this many web searches and pages opened. */
  searches: number;
  fetches: number;
  /** What is set aside for the pages read: the person pays only what is really used. */
  web: AiWeb;
};

export const AI_DEPTHS: Record<AiDepth, AiDepthDef> = {
  standard: {
    label: "Standard review",
    about: "Checks the main requirements. Quicker and cheaper.",
    model: "claude-sonnet-5-5",
    effort: "medium",
    maxTokens: 16000,
    searches: 4,
    fetches: 3,
    web: { searches: 4, inputTokens: 150_000 },
  },
  deep: {
    label: "In-depth review",
    about: "Searches more and looks at it more carefully. Slower and costs more.",
    model: "claude-opus-5-5",
    effort: "high",
    maxTokens: 24000,
    searches: 8,
    fetches: 6,
    web: { searches: 8, inputTokens: 250_000 },
  },
};

/** The most one question to the AI may take, in seconds: then it is cut. The screen shows it while it works. */
export const AI_MAX_SECONDS = 270;

export const isDepth = (v: unknown): v is AiDepth => v === "standard" || v === "deep";

/** "A$1.38". */
export const audText = (cents: number) => `A$${(cents / 100).toFixed(2)}`;
