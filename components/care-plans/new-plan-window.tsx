"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { createPlan } from "@/lib/care-plans/actions";
import { Field, FormError, selectClass } from "@/components/app-shell/form-parts";
import { Modal } from "@/components/app-shell/modal";
import { useAction } from "@/components/app-shell/use-action";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// "New plan" (docs/base-medical-condition.md, NQSphere; mockup nqsphere-care-medical-conditions.html, window "New plan"):
// the child, the name of the condition (required) and a template or "Blank" (Irene, 16/12/2026: blank = everything blank).
// The same window for every kind of plan and every role.

export type TemplateOption = { key: string; name: string; description: string; comm: number; risks: number };

const BLANK = "";

export function NewPlanButton({
  kindKey,
  href,
  noun,
  titleLabel,
  childrenList: childOptions,
  templates,
  childId,
  label = "New plan",
  variant,
  size = "sm",
  rowsTitle = "Risk minimisation plan",
}: {
  /** What the table of the template rows is called in this kind. */
  rowsTitle?: string;
  kindKey: string;
  /** The page of the list: the new plan opens at `${href}/${id}`. */
  href: string;
  noun: string;
  titleLabel: string;
  childrenList: { id: string; name: string }[];
  templates: TemplateOption[];
  /** The child the window starts with. */
  childId?: string;
  label?: string;
  variant?: "outline";
  size?: "sm" | "default";
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" size={size} variant={variant} onClick={() => setOpen(true)}>
        {!childId && <Plus className="size-4" strokeWidth={1.75} />} {label}
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title={`New ${noun.toLowerCase()}`}>
        <NewPlanForm
          kindKey={kindKey}
          titleLabel={titleLabel}
          childOptions={childOptions}
          templates={templates}
          childId={childId}
          rowsTitle={rowsTitle}
          onCancel={() => setOpen(false)}
          onCreated={(id) => router.push(`${href}/${id}`)}
        />
      </Modal>
    </>
  );
}

function NewPlanForm({
  kindKey,
  titleLabel,
  childOptions,
  templates,
  childId: first,
  rowsTitle,
  onCancel,
  onCreated,
}: {
  rowsTitle: string;
  kindKey: string;
  titleLabel: string;
  childOptions: { id: string; name: string }[];
  templates: TemplateOption[];
  childId?: string;
  onCancel: () => void;
  onCreated: (id: string) => void;
}) {
  const [childId, setChildId] = useState(first && childOptions.some((c) => c.id === first) ? first : (childOptions.length === 1 ? childOptions[0].id : ""));
  const [title, setTitle] = useState("");
  const [template, setTemplate] = useState(BLANK);
  const { pending, error, setError, run } = useAction();
  const picked = templates.find((t) => t.key === template);
  function submit() {
    if (!childId) return setError("Choose the child.");
    if (title.trim().length < 2) return setError(`${titleLabel} is required.`);
    run(
      async () => {
        const result = await createPlan(kindKey, childId, title, template || null);
        if (result.error === undefined && result.id) onCreated(result.id);
        return result;
      },
    );
  }

  return (
    <div className="space-y-4">
      <Field label="Child" htmlFor="np-child">
        <select id="np-child" className={selectClass} value={childId} onChange={(e) => setChildId(e.target.value)}>
          <option value="">Choose a child</option>
          {childOptions.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label={titleLabel} htmlFor="np-title" hint="It names the plan and is used in the texts of the template.">
        <Input id="np-title" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} />
      </Field>
      <Field
        label="Start from"
        htmlFor="np-template"
        hint={
          picked
            ? `${picked.description ? `${picked.description} ` : ""}It fills ${picked.comm ? `${picked.comm} lines of the communication plan and ` : ""}${picked.risks} rows of "${rowsTitle}". You can change all of them.`
            : "Blank: nothing is filled in. You write everything."
        }
      >
        <select id="np-template" className={selectClass} value={template} onChange={(e) => setTemplate(e.target.value)}>
          <option value={BLANK}>Blank: no template</option>
          {templates.map((t) => (
            <option key={t.key} value={t.key}>
              {t.name}
            </option>
          ))}
        </select>
      </Field>
      <FormError message={error} />
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" disabled={pending} onClick={onCancel}>
          Cancel
        </Button>
        <Button type="button" disabled={pending} onClick={submit}>
          {pending ? "Creating..." : "Create plan"}
        </Button>
      </div>
    </div>
  );
}
