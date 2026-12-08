import { answerText, isEmpty } from "@/lib/forms/answers";
import { cn } from "@/lib/utils";
import type { Answers, FieldDef } from "@/lib/forms/types";

// How a question of family feedback looks, both to the parent who answers it and to whoever reads the answer (Irene,
// 08/12/2026: a bare "4" was ugly; show the same the parents see). The page of the parent uses the same pills and options.

export const optionPill = (on: boolean) =>
  cn(
    "rounded-full border px-3 py-1.5 text-sm",
    on ? "border-nq-acc bg-nq-accbg text-nq-acc" : "border-nq-line bg-white text-nq-ink2",
  );

/** The pills of a question; empty for the ones answered by writing. */
export function optionsOf(field: FieldDef): { key: string; label: string }[] {
  if (field.type === "yes_no")
    return [
      { key: "yes", label: "Yes" },
      { key: "no", label: "No" },
    ];
  return field.type === "choice" ? (field.options ?? []) : [];
}

/** What one parent answered: every question, with the pill they chose marked, or what they wrote. */
export function FamilyAnswers({ fields, answers }: { fields: FieldDef[]; answers: Answers }) {
  return (
    <dl className="space-y-3 text-sm">
      {fields
        .filter((f) => f.type !== "info")
        .map((f) => {
          const value = answers[f.key];
          const empty = value === undefined || isEmpty(value);
          const options = optionsOf(f);
          return (
            <div key={f.key} className="space-y-1.5">
              <dt className="font-medium">{f.label}</dt>
              <dd>
                {/* A question with pills always shows them, none marked when not answered (Irene, 08/12/2026: "es confuso ver
                    en una respuesta bolas y en otra no"). */}
                {options.length > 0 ? (
                  <span className="flex flex-wrap gap-2">
                    {options.map((o) => (
                      <span key={o.key} className={cn(optionPill(value === o.key), value === o.key && "font-semibold")}>
                        {o.label}
                        {value === o.key && <span className="sr-only"> (chosen)</span>}
                      </span>
                    ))}
                    {empty && <span className="sr-only">No answer</span>}
                  </span>
                ) : empty ? (
                  <span className="text-nq-ink3">No answer</span>
                ) : (
                  <span className="whitespace-pre-line break-words">{answerText(f, value)}</span>
                )}
              </dd>
            </div>
          );
        })}
    </dl>
  );
}
