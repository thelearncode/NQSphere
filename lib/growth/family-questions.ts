import { checkDesign } from "@/lib/forms/content";
import { formKind, SCALE } from "@/lib/forms/kinds";
import type { FieldDef, FormContent } from "@/lib/forms/types";

// The questions a parent answers, chosen by the coordinator for each round (docs/base-growth-plan.md, point 5; Irene,
// 07/12/2026): she starts from the questions of the service, from an example or from one of her own templates, changes
// them and adds more. A round keeps its own copy, so changing a template later never touches a round already sent.
// Pure data: used by the server and by the screen.

/** What the coordinator picks for a question. A scale is a "choice" with the answers s1 to s5. */
export type QuestionKind = "scale" | "short_text" | "long_text" | "yes_no" | "other";

export const QUESTION_KIND_LABEL: Record<Exclude<QuestionKind, "other">, string> = {
  scale: "Scale 1 to 5",
  short_text: "Short answer",
  long_text: "Written answer",
  yes_no: "Yes / No",
};

export const MAX_QUESTIONS = 20;

export function kindOf(f: FieldDef): QuestionKind {
  if (f.type === "choice" && (f.options ?? []).length > 0 && (f.options ?? []).every((o) => /^s[1-9]$/.test(o.key)))
    return "scale";
  if (f.type === "short_text" || f.type === "long_text" || f.type === "yes_no") return f.type;
  return "other";
}

/** A question of this kind, with a key of its own (the answers are saved under it). */
export function newQuestion(kind: Exclude<QuestionKind, "other">, label = ""): FieldDef {
  const key = `q_${Math.random().toString(36).slice(2, 9)}`;
  return withKind({ key, label, type: "long_text" }, kind);
}

/** The same question as another kind (the text and the key stay). */
export function withKind(f: FieldDef, kind: Exclude<QuestionKind, "other">): FieldDef {
  const { options: _options, ...rest } = f;
  void _options;
  return kind === "scale" ? { ...rest, type: "choice", options: SCALE } : { ...rest, type: kind };
}

/** A set of questions to start from. */
export type QuestionSet = {
  /** "service", "example:<key>" or "mine:<id>". */
  key: string;
  label: string;
  /** The title of the section the parent sees. */
  title: string;
  fields: FieldDef[];
  /** Only the coordinator's own templates: its id, to delete it. */
  templateId?: string;
};

const scale = (key: string, label: string): FieldDef => ({ key, label, type: "choice", options: SCALE });
const text = (key: string, label: string): FieldDef => ({ key, label, type: "long_text" });

/**
 * Two examples that come with the app (Irene, 07/12/2026: "un ejemplo para niños en school holidays y otro para niños
 * regulares"). The coordinator can't change them, but she can start from one and save her own copy. The wording is an
 * Opción de Claude, to be reviewed by Irene and Helen.
 */
export const EXAMPLE_SETS: QuestionSet[] = [
  {
    key: "example:regular",
    label: "Example: regular children",
    title: "About the educator",
    fields: [
      scale("welcome", "I feel welcome and well informed"),
      scale("happy_safe", "My child is happy and safe"),
      scale("learning", "I know what my child is learning"),
      text("does_well", "What does the educator do really well?"),
      text("could_be_better", "Is there anything that could be better?"),
    ],
  },
  {
    key: "example:school_holidays",
    label: "Example: school holidays",
    title: "About school holidays care",
    fields: [
      scale("sh_enjoyed", "My child enjoyed coming to school holidays care"),
      scale("sh_activities", "The activities were interesting and right for my child's age"),
      scale("sh_informed", "I knew what the program and the days were"),
      text("sh_favourite", "What did your child enjoy most?"),
      text("sh_better", "What would make our school holidays program better?"),
    ],
  },
];

/** The questions as one section (the parent sees them in the order they are in). */
export function toContent(title: string, fields: FieldDef[]): FormContent {
  return { v: 1, sections: [{ key: "questions", title: title.trim() || "About the educator", fields }] };
}

/** Every question of a form in one list, with the title of its first section. A form with several sections is flattened. */
export function flatten(content: FormContent): { title: string; fields: FieldDef[] } {
  return {
    title: content.sections[0]?.title ?? "About the educator",
    fields: content.sections.flatMap((s) => s.fields),
  };
}

/** The rules of the questions of a round or a template: the rules of the form (lib/forms/content.ts) and these. */
export function checkQuestions(raw: unknown): { ok: true; content: FormContent } | { ok: false; error: string } {
  const checked = checkDesign("growth_family", raw, null);
  if (!checked.ok) return checked;
  const kind = formKind("growth_family")!;
  const fields = checked.content.sections.flatMap((s) => s.fields);
  if (fields.length === 0) return { ok: false, error: "Add at least one question." };
  if (fields.length > MAX_QUESTIONS) return { ok: false, error: `At most ${MAX_QUESTIONS} questions.` };
  if (fields.some((f) => !kind.fieldTypes?.includes(f.type)))
    return { ok: false, error: "A question has a type this form does not use." };
  // Nothing hidden by another answer, nothing required: a parent answers what they want.
  const clean = checked.content.sections.map((s) => ({
    ...s,
    fields: s.fields.map(({ showIf: _showIf, required: _required, ...f }) => {
      void _showIf;
      void _required;
      return f;
    }),
  }));
  return { ok: true, content: { v: 1, sections: clean } };
}
