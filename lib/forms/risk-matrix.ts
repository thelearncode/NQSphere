// The ACECQA "Risk Assessment and Management Tool" matrix (updated 27 January 2026), copied clean from riskcare's
// lib/ra-template/risk-matrix.ts (read only). Used by the "risk" column of a table question (docs/base-medical-condition.md,
// Irene, 22/11/2026: the risk level is the ACECQA matrix, optional). The answer of the column is "consequence.likelihood",
// for example "major.possible"; the level is never stored: it is calculated from the two.

export const LIKELIHOODS = [
  { key: "rare", label: "Rare" },
  { key: "unlikely", label: "Unlikely" },
  { key: "possible", label: "Possible" },
  { key: "likely", label: "Likely" },
  { key: "almost_certain", label: "Almost certain" },
] as const;

/** Rows of the matrix as ACECQA prints them: the worst consequence first. */
export const CONSEQUENCES = [
  { key: "major", label: "Major" },
  { key: "significant", label: "Significant" },
  { key: "moderate", label: "Moderate" },
  { key: "minor", label: "Minor" },
  { key: "insignificant", label: "Insignificant" },
] as const;

export const RISK_LEVELS = ["Very low", "Low", "Moderate", "High", "Critical"] as const;
export type RiskLevel = (typeof RISK_LEVELS)[number];

// One entry per consequence; values follow the LIKELIHOODS order (Rare -> Almost certain).
const MATRIX: Record<string, readonly RiskLevel[]> = {
  major: ["Moderate", "High", "High", "Critical", "Critical"],
  significant: ["Moderate", "Moderate", "High", "High", "Critical"],
  moderate: ["Low", "Moderate", "Moderate", "High", "High"],
  minor: ["Very low", "Low", "Moderate", "Moderate", "Moderate"],
  insignificant: ["Very low", "Very low", "Low", "Moderate", "Moderate"],
};

/** The colours printed in the ACECQA matrix. */
export const RISK_COLOURS: Record<RiskLevel, string> = {
  "Very low": "#8eb86a",
  Low: "#67a844",
  Moderate: "#ffc220",
  High: "#f5822a",
  Critical: "#e8404e",
};

export const riskKey = (consequence: string, likelihood: string) => `${consequence}.${likelihood}`;

/** The two parts of an answer, or null if it is not a valid one. */
export function splitRisk(value: unknown): { consequence: string; likelihood: string } | null {
  if (typeof value !== "string") return null;
  const [consequence, likelihood] = value.split(".");
  if (!CONSEQUENCES.some((c) => c.key === consequence) || !LIKELIHOODS.some((l) => l.key === likelihood)) return null;
  return { consequence, likelihood };
}

/** The level of an answer ("major.possible" -> High), or null if there is none. */
export function riskLevelOf(value: unknown): RiskLevel | null {
  const parts = splitRisk(value);
  if (!parts) return null;
  return MATRIX[parts.consequence][LIKELIHOODS.findIndex((l) => l.key === parts.likelihood)] ?? null;
}

/** The level a cell of the matrix has (to draw the matrix). */
export const levelAt = (consequence: string, likelihoodIndex: number): RiskLevel => MATRIX[consequence][likelihoodIndex];

/** "High (Major, Possible)" for the paper and the lists. */
export function riskText(value: unknown): string {
  const parts = splitRisk(value);
  const level = riskLevelOf(value);
  if (!parts || !level) return "";
  const c = CONSEQUENCES.find((x) => x.key === parts.consequence)?.label;
  const l = LIKELIHOODS.find((x) => x.key === parts.likelihood)?.label;
  return `${level} (${c}, ${l})`;
}

/** The highest level of some answers (the level of a whole plan, for the list). */
export function highestRisk(values: unknown[]): RiskLevel | null {
  let best = -1;
  for (const v of values) {
    const level = riskLevelOf(v);
    if (level) best = Math.max(best, RISK_LEVELS.indexOf(level));
  }
  return best >= 0 ? RISK_LEVELS[best] : null;
}
