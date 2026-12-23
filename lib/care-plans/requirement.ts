import { answerText } from "@/lib/forms/answers";
import type { Answers, FormContent, PlanSigner } from "@/lib/forms/types";
import type { PlanState, PlanStatus } from "@/lib/care-plans/model";

// The rules of Parent Requirements (docs/base-parent-requirements.md, "NQSphere"; Irene, 16/12/2026). Pure: the list,
// the sheet and the server use the same ones.

export const REQUIREMENT_KIND = "parent_requirement";
export const REPLACED_BY_COPY = "Replaced by the new signed copy";

/** Whoever writes it signs first, then the other one. The coordinator only writes it: the parent first. */
export function signersFor(author: PlanSigner | null, serviceSigns: boolean): PlanSigner[] {
  const two: PlanSigner[] = author === "educator" ? ["educator", "parent"] : ["parent", "educator"];
  return serviceSigns ? [...two, "service"] : two;
}

export type ChangedField = { key: string; label: string; before: string; after: string };

/** The questions whose answer is not the same, as text (before and after). */
export function changedFields(content: FormContent, before: Answers, after: Answers): ChangedField[] {
  return content.sections
    .flatMap((s) => s.fields)
    .filter((f) => f.type !== "info")
    .flatMap((f) => {
      const was = answerText(f, before[f.key]);
      const now = answerText(f, after[f.key]);
      return was === now ? [] : [{ key: f.key, label: f.label, before: was, after: now }];
    });
}

/** The line of the History: what changed, with the words before and after. */
export const changeText = (changes: ChangedField[]) =>
  changes.map((c) => `${c.label}: "${c.before || "—"}" → "${c.after || "—"}"`).join("; ");

export type Turn = PlanSigner | null;

/** Whose signature is next; null = nobody's (signed or archived). */
export function nextSigner(plan: { status: PlanStatus; steps: { key: string; state: string }[] }): Turn {
  if (plan.status !== "waiting") return null;
  const step = plan.steps.find((s) => s.key.startsWith("sign_") && s.state === "now");
  return step ? (step.key.slice("sign_".length) as PlanSigner) : null;
}

/** The usual order of the list: what needs someone first. */
export const STATE_ORDER: Record<PlanState | "needed", number> = { needed: 0, waiting: 1, draft: 1, expired: 2, renewal: 2, signed: 3, archived: 4 };

export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);
