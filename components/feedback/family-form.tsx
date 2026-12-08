"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormError, textareaClass } from "@/components/app-shell/form-parts";
import { optionPill, optionsOf } from "@/components/feedback/family-answers";
import { cn } from "@/lib/utils";
import { submitFamilyFeedback } from "@/lib/growth/feedback-public-actions";
import type { FieldDef, FormContent } from "@/lib/forms/types";

// The page of a parent (docs/base-growth-plan.md, point 5): the form of the round, a box about their name that is always
// there, and Send. No login. The sentence about who sees the answers is the same as the one of the email.

export function FamilyForm({
  token,
  form,
  educator,
  coordinator,
}: {
  token: string;
  form: FormContent;
  educator: string;
  coordinator: string;
}) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [nameOk, setNameOk] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const first = educator.trim().split(/\s+/)[0] || educator;
  const set = (key: string, value: string) => setAnswers((a) => ({ ...a, [key]: value }));

  async function send() {
    setPending(true);
    setError(null);
    const result = await submitFamilyFeedback(token, answers, nameOk);
    setPending(false);
    if (result.error) setError(result.error);
    else setDone(result.ok ?? "Thank you! Your answers were sent.");
  }

  if (done) {
    return (
      <div className="space-y-2 text-center">
        <p className="text-lg font-medium">{done}</p>
        <p className="text-sm text-nq-ink2">You can close this page.</p>
      </div>
    );
  }

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        void send();
      }}
    >
      {form.sections.map((s) => (
        <section key={s.key} className="space-y-4">
          {form.sections.length > 1 && <h2 className="text-base font-medium">{s.title}</h2>}
          {s.fields.map((f) => (
            <Question key={f.key} field={f} value={answers[f.key] ?? ""} onChange={(v) => set(f.key, v)} />
          ))}
        </section>
      ))}

      <div className="space-y-3 rounded-lg bg-nq-page px-4 py-3 text-sm">
        <p className="text-nq-ink2">
          Your answers go to {coordinator} first and may be shared with {first}. You choose if {first} can also see your
          name.
        </p>
        <label className="flex cursor-pointer items-start gap-2.5">
          <input
            type="checkbox"
            checked={nameOk}
            onChange={(e) => setNameOk(e.target.checked)}
            className="mt-0.5 size-4 shrink-0 cursor-pointer accent-nq-acc"
          />
          <span>{first} may also see my name</span>
        </label>
      </div>

      <FormError message={error} />
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Sending..." : "Send my answers"}
      </Button>
    </form>
  );
}

function Question({ field, value, onChange }: { field: FieldDef; value: string; onChange: (v: string) => void }) {
  const id = `q-${field.key}`;
  if (field.type === "info")
    return <p className="whitespace-pre-line rounded-lg bg-nq-page px-3 py-2 text-sm text-nq-ink2">{field.label}</p>;
  const options = optionsOf(field);
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium">
        {field.label}
        {field.required && <span className="text-nq-bad"> *</span>}
      </label>
      {field.help && <p className="text-xs text-nq-ink3">{field.help}</p>}
      {field.type === "long_text" ? (
        <textarea
          id={id}
          value={value}
          maxLength={3000}
          onChange={(e) => onChange(e.target.value)}
          className={textareaClass}
        />
      ) : field.type === "short_text" ? (
        <Input id={id} value={value} maxLength={300} onChange={(e) => onChange(e.target.value)} className="bg-white" />
      ) : (
        <div id={id} className="flex flex-wrap gap-2" role="radiogroup" aria-label={field.label}>
          {options.map((o) => (
            <button
              key={o.key}
              type="button"
              role="radio"
              aria-checked={value === o.key}
              className={cn(optionPill(value === o.key), "transition-colors", value !== o.key && "hover:bg-nq-hover")}
              onClick={() => onChange(value === o.key ? "" : o.key)}
            >
              {o.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
