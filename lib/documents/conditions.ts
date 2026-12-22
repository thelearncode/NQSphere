// "Only asked of people who…": a document of the list can be asked only of the people of a role who answered Yes to a
// question of their professional details in The Team (Irene, 21/12/2026: the Emergency Bushfire Plan "debe ser
// obligatorio si la educadora vive en determinada zona… un check en el maestro de la educadora"). The questions are
// system questions of the form of The Team (lib/forms/kinds.ts, TEAM_MEMBER), so the app can rely on their key.
// Adding another condition = one more line here and the same question in the form.
export const DOC_CONDITIONS = [{ key: "bushfire_zone", label: "Lives in a bushfire zone" }] as const;

export type DocCondition = (typeof DOC_CONDITIONS)[number]["key"];

export const isCondition = (key: unknown): key is DocCondition => DOC_CONDITIONS.some((c) => c.key === key);

export const conditionLabel = (key: string | null) => DOC_CONDITIONS.find((c) => c.key === key)?.label ?? null;

/** The conditions a person meets: the questions of her professional details answered Yes. */
export const flagsOf = (answers: Record<string, unknown> | null | undefined): string[] =>
  DOC_CONDITIONS.filter((c) => answers?.[c.key] === "yes").map((c) => c.key);
