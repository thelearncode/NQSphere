// How many Australian dollars one US dollar is today. Anthropic charges NQSphere in US dollars and people pay in
// Australian dollars, so a use is priced with the rate of the day (Irene, 09/12/2026: it is never a fixed number).
// Frankfurter: free, no key, the reference rates of the European Central Bank. Nothing about anybody is sent.

const RATE_URL = "https://api.frankfurter.dev/v1/latest?base=USD&symbols=AUD";
const MAX_OLD_DAYS = 7;
const DAY = 86_400_000;

let last: { rate: number; at: number } | null = null;

/**
 * Asked at most once a day (kept in memory). If the service does not answer, the last rate is used for up to a week.
 * null: there is no rate to price with, so the AI is not used.
 */
export async function usdToAud(now = Date.now()): Promise<number | null> {
  if (last && now - last.at < DAY) return last.rate;
  try {
    const response = await fetch(RATE_URL, { cache: "no-store", signal: AbortSignal.timeout(8000) });
    const body = (await response.json()) as { rates?: { AUD?: unknown } };
    const rate = body.rates?.AUD;
    // Outside this range it is not a rate but a broken answer.
    if (response.ok && typeof rate === "number" && rate > 0.5 && rate < 5) {
      last = { rate, at: now };
      return rate;
    }
  } catch {
    // Falls back to the last rate below.
  }
  return last && now - last.at < MAX_OLD_DAYS * DAY ? last.rate : null;
}
