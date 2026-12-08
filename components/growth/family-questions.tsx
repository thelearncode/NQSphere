"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Fold } from "@/components/app-shell/fold";
import { FormError, selectClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { cn } from "@/lib/utils";
import { deleteFamilyTemplate, saveFamilyTemplate } from "@/lib/growth/family-template-actions";
import {
  kindOf,
  MAX_QUESTIONS,
  newQuestion,
  QUESTION_KIND_LABEL,
  toContent,
  withKind,
  type QuestionKind,
  type QuestionSet,
} from "@/lib/growth/family-questions";
import type { FieldDef } from "@/lib/forms/types";

// The questions the parents will answer in this round (docs/base-growth-plan.md, point 5; Irene, 07/12/2026). She starts from
// the questions of the service, from an example or from a template of her own, changes them, adds more, and can keep the
// result as a template. The section starts folded and says how many questions there are.

const TYPES = Object.keys(QUESTION_KIND_LABEL) as Exclude<QuestionKind, "other">[];

export function FamilyQuestions({
  sets,
  title,
  fields,
  onChange,
}: {
  sets: QuestionSet[];
  title: string;
  fields: FieldDef[];
  onChange: (next: { title: string; fields: FieldDef[] }) => void;
}) {
  const [from, setFrom] = useState(sets[0]?.key ?? "");
  const [name, setName] = useState("");
  const [saved, setSaved] = useState<string | null>(null);
  const { pending, error, run } = useAction();
  const current = sets.find((s) => s.key === from);

  const set = (next: FieldDef[]) => {
    setSaved(null);
    onChange({ title, fields: next });
  };
  const start = (key: string) => {
    const s = sets.find((x) => x.key === key);
    if (!s) return;
    setFrom(key);
    setSaved(null);
    setName(s.templateId ? s.label.replace(/^My template: /, "") : "");
    onChange({ title: s.title, fields: s.fields.map((f) => ({ ...f })) });
  };
  const move = (i: number, by: -1 | 1) => {
    const j = i + by;
    if (j < 0 || j >= fields.length) return;
    const next = [...fields];
    [next[i], next[j]] = [next[j], next[i]];
    set(next);
  };

  return (
    <Fold
      title="The questions"
      summary={
        <>
          {fields.length} {fields.length === 1 ? "question" : "questions"}
          {current && ` · from: ${current.label}`}
        </>
      }
      hint="What the parents will answer. Change them for this round, or keep them as a template."
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-end gap-3">
          <label className="block text-[13px] text-nq-ink2">
            Start from
            <select
              value={from}
              onChange={(e) => start(e.target.value)}
              className={cn(selectClass, "mt-1 block h-9 w-72 bg-white")}
            >
              {sets.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          {current?.templateId && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={pending}
              onClick={() =>
                run(
                  () => deleteFamilyTemplate(current.templateId!),
                  () => start(sets[0].key),
                )
              }
            >
              <Trash2 className="size-4" strokeWidth={1.75} /> Delete this template
            </Button>
          )}
        </div>

        <ol className="space-y-2">
          {fields.map((f, i) => {
            const kind = kindOf(f);
            return (
              <li key={f.key} className="flex flex-wrap items-center gap-2">
                <span className="w-5 text-right text-xs text-nq-ink3">{i + 1}</span>
                <Input
                  aria-label={`Question ${i + 1}`}
                  value={f.label}
                  maxLength={200}
                  onChange={(e) => set(fields.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
                  className="min-w-[16rem] flex-1 bg-white"
                />
                <select
                  aria-label={`Type of question ${i + 1}`}
                  value={kind}
                  disabled={kind === "other"}
                  onChange={(e) =>
                    set(
                      fields.map((x, j) =>
                        j === i ? withKind(x, e.target.value as Exclude<QuestionKind, "other">) : x,
                      ),
                    )
                  }
                  className={cn(selectClass, "h-9 w-40 bg-white")}
                >
                  {kind === "other" && <option value="other">Other</option>}
                  {TYPES.map((t) => (
                    <option key={t} value={t}>
                      {QUESTION_KIND_LABEL[t]}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  aria-label={`Move question ${i + 1} up`}
                  disabled={i === 0}
                  onClick={() => move(i, -1)}
                  className="rounded-md p-1.5 text-nq-ink3 hover:bg-nq-hover disabled:opacity-25"
                >
                  <ArrowUp className="size-4" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  aria-label={`Move question ${i + 1} down`}
                  disabled={i === fields.length - 1}
                  onClick={() => move(i, 1)}
                  className="rounded-md p-1.5 text-nq-ink3 hover:bg-nq-hover disabled:opacity-25"
                >
                  <ArrowDown className="size-4" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  aria-label={`Remove question ${i + 1}`}
                  onClick={() => set(fields.filter((_, j) => j !== i))}
                  className="rounded-md p-1.5 text-nq-ink3 hover:bg-nq-hover hover:text-nq-ink2"
                >
                  <Trash2 className="size-4" strokeWidth={1.75} />
                </button>
              </li>
            );
          })}
        </ol>
        {fields.length === 0 && <p className="text-sm text-nq-warn">Add at least one question.</p>}
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={fields.length >= MAX_QUESTIONS}
          onClick={() => set([...fields, newQuestion("long_text")])}
        >
          <Plus className="size-4" strokeWidth={1.75} /> Add a question
        </Button>
        <p className="text-xs text-nq-ink3">The question about the name is always asked and can&apos;t be removed.</p>

        <div className="flex flex-wrap items-center gap-2 border-t border-nq-line pt-3">
          <Input
            aria-label="Name of the template"
            placeholder="Name of the template, for example Older children"
            value={name}
            maxLength={60}
            onChange={(e) => setName(e.target.value)}
            className="w-72 bg-white"
          />
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={pending || !name.trim() || fields.length === 0 || fields.some((f) => !f.label.trim())}
            onClick={() => {
              setSaved(null);
              run(
                () => saveFamilyTemplate(name, toContent(title, fields)),
                () => setSaved(name.trim()),
              );
            }}
          >
            Save as my template
          </Button>
          {saved && !error && (
            <span className="text-[13px] text-nq-ok">Saved &quot;{saved}&quot;. It is in the list above.</span>
          )}
        </div>
        <FormError message={error} />
      </div>
    </Fold>
  );
}
