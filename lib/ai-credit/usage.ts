// What a use of the AI used, and one line of Platform → AI usage: whether it paid what it cost. Pure.

import { gstInCents } from "./price";

/** The `usage` of an Anthropic answer. */
export type AiUsage = {
  input_tokens: number;
  output_tokens: number;
  cache_creation_input_tokens?: number | null;
  cache_read_input_tokens?: number | null;
  server_tool_use?: { web_search_requests?: number | null } | null;
  /** The model that answered, when it is known. */
  answered_by?: string;
};

/** The AI was cut or failed after it had started: the person is not charged, but Anthropic charges what it had done. */
export class AiCallFailed extends Error {
  readonly usage: AiUsage;
  constructor(message: string, usage: AiUsage) {
    super(message);
    this.usage = usage;
  }
}

export type AiUseResult = "Loses money" | "Paid" | "Not known";

export type AiUseMoney = {
  /** Taken from the person (while it is not finished, what is set aside). */
  chargedCents: number;
  gstCents: number;
  /** What Anthropic charged, in Australian cents with decimals; null if not known. */
  costCents: number | null;
  /** Charged, less the GST, less the cost. */
  leftCents: number | null;
  result: AiUseResult;
  note: string;
};

export type AiUse = AiUseMoney & {
  id: string;
  /** YYYY-MM-DD and as the person sees it. */
  day: string;
  when: string;
  person: string;
  service: string;
  what: string;
};

/** A use still open after this long will not finish by itself. */
const STUCK_MINUTES = 15;

/** null: nothing happened (the AI did not even start), so it is not a line. */
export function buildAiUse(input: {
  chargedCents: number;
  /** null when it is finished. */
  pendingMinutes: number | null;
  shortfallCents: number;
  /** What was kept of its cost. */
  kept: { costCents: number; cut: boolean; otherModel: boolean } | null;
  /** Worked out later, when nothing was kept. */
  guessCents: number | null;
}): AiUseMoney | null {
  const pending = input.pendingMinutes !== null;
  const costCents = input.kept?.costCents ?? input.guessCents;
  if (!pending && !input.chargedCents && !costCents) return null;

  const notes: string[] = [];
  if (pending) {
    notes.push(
      input.pendingMinutes! > STUCK_MINUTES
        ? "Never finished: the most it could cost was kept from them. Give it back with Add credit."
        : "In progress",
    );
  }
  if (input.kept?.cut) notes.push("Cut or failed after it started: not charged. It may have cost more.");
  if (input.shortfallCents > 0) notes.push("Their credit did not cover all of it.");
  if (input.kept?.otherModel) notes.push("Another model answered: check its price.");
  if (!input.kept && input.guessCents !== null) notes.push("Cost worked out later, without the searches.");

  const gstCents = pending ? 0 : gstInCents(input.chargedCents);
  const leftCents = pending || costCents === null ? null : input.chargedCents - gstCents - costCents;
  const result = leftCents === null ? "Not known" : leftCents < -0.005 ? "Loses money" : "Paid";
  if (result === "Loses money" && !notes.length) notes.push("It cost more than the most they were told.");
  return {
    chargedCents: input.chargedCents,
    gstCents,
    costCents,
    leftCents,
    result,
    note: notes.join(" "),
  };
}
