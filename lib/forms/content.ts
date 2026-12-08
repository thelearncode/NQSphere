import { formKind, systemAsField, systemField, type FormKind } from "@/lib/forms/kinds";
import { AGE_CONDITIONS } from "@/lib/forms/dates";
import {
  FIELD_TYPES,
  canBeCondition,
  hasOptions,
  QUALITY_AREAS,
  type FieldDef,
  type FieldOption,
  type FieldType,
  type FormContent,
  type SectionDef,
} from "@/lib/forms/types";

// The rules of a design. Two ways to use them, the same rules:
//   - checkDesign: what the designer sends to be saved. Any problem = an error to show; nothing is fixed silently.
//   - readContent: what comes from the database. Never breaks a screen: what is wrong is dropped, and a system question
//     that is missing comes back (a design changed outside the app can't take away what the app needs).

export const KEY_PATTERN = /^[a-z][a-z0-9_]{0,39}$/;
const ROLE_PATTERN = /^[A-Z][A-Z0-9_]*$/;
export const LIMITS = {
  sections: 20,
  fields: 150,
  fieldsPerSection: 60,
  title: 80,
  label: 200,
  infoText: 1000,
  help: 300,
  options: 50,
  optionLabel: 80,
  roles: 10,
} as const;

type Result = { content: FormContent; problems: string[] };

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

function normalise(kind: FormKind, raw: unknown, publishedTypes: Map<string, FieldType>): Result {
  const problems: string[] = [];
  const sectionsIn = isRecord(raw) && Array.isArray(raw.sections) ? raw.sections : [];
  if (sectionsIn.length === 0) problems.push("The form needs at least one section.");
  if (sectionsIn.length > LIMITS.sections) problems.push(`A form has at most ${LIMITS.sections} sections.`);

  const sectionKeys = new Set<string>();
  const fieldKeys = new Set<string>();
  const sections: SectionDef[] = [];
  let total = 0;

  for (const s of sectionsIn.slice(0, LIMITS.sections)) {
    if (!isRecord(s)) continue;
    const key = str(s.key);
    const title = str(s.title);
    if (!KEY_PATTERN.test(key) || sectionKeys.has(key)) {
      problems.push("A section has a wrong or repeated key.");
      continue;
    }
    sectionKeys.add(key);
    if (!title) problems.push("Every section needs a title.");
    if (title.length > LIMITS.title) problems.push(`Section "${title.slice(0, 30)}...": the title is too long.`);

    let roles: string[] | undefined;
    if (Array.isArray(s.roles) && s.roles.length > 0) {
      if (!kind.sectionsByRole) problems.push(`Section "${title}": this form can't be limited to roles.`);
      else roles = [...new Set(s.roles.map(str).filter((r) => ROLE_PATTERN.test(r)))].slice(0, LIMITS.roles);
    }

    const fieldsIn = Array.isArray(s.fields) ? s.fields : [];
    if (fieldsIn.length > LIMITS.fieldsPerSection) problems.push(`Section "${title}" has too many questions.`);
    const fields: FieldDef[] = [];
    for (const f of fieldsIn.slice(0, LIMITS.fieldsPerSection)) {
      const field = normaliseField(kind, f, fieldKeys, publishedTypes, problems);
      if (field) fields.push(field);
    }
    total += fields.length;
    sections.push({ key, title: title.slice(0, LIMITS.title), ...(roles?.length ? { roles } : {}), fields });
  }
  if (total > LIMITS.fields) problems.push(`A form has at most ${LIMITS.fields} questions.`);

  // Every system question is there, with its type.
  for (const s of kind.system) {
    if (fieldKeys.has(s.key)) continue;
    problems.push(`"${s.label}" can't be removed: the app needs it.`);
    if (sections.length === 0) sections.push({ key: "main", title: "Details", fields: [] });
    sections[0].fields.push(systemAsField(s));
    fieldKeys.add(s.key);
  }

  // "Show only if" points to a question that exists, can be a condition, and has that answer.
  const all = new Map(sections.flatMap((sec) => sec.fields).map((f) => [f.key, f]));
  for (const sec of sections) {
    for (const f of sec.fields) {
      if (!f.showIf) continue;
      const target = all.get(f.showIf.field);
      const valid =
        target &&
        target.key !== f.key &&
        canBeCondition(target.type) &&
        (target.type === "yes_no"
          ? f.showIf.equals === "yes" || f.showIf.equals === "no"
          : target.type === "date"
            ? AGE_CONDITIONS.some((o) => o.key === f.showIf?.equals)
            : (target.options ?? []).some((o) => o.key === f.showIf?.equals));
      if (!valid) {
        problems.push(`"${f.label}": the "Show only if" question or answer is not valid.`);
        delete f.showIf;
      }
    }
  }
  return { content: { v: 1, sections }, problems };
}

function normaliseField(
  kind: FormKind,
  f: unknown,
  keys: Set<string>,
  publishedTypes: Map<string, FieldType>,
  problems: string[],
): FieldDef | null {
  if (!isRecord(f)) return null;
  const key = str(f.key);
  const label = str(f.label);
  const typeIn = str(f.type) as FieldType;
  if (!KEY_PATTERN.test(key) || keys.has(key)) {
    problems.push("A question has a wrong or repeated key.");
    return null;
  }
  if (!FIELD_TYPES.includes(typeIn)) {
    problems.push(`"${label || key}": the type is not valid.`);
    return null;
  }
  const sys = systemField(kind, key);
  let type = typeIn;
  if (sys && type !== sys.type) {
    problems.push(`"${label}": the app needs this question as it is; its type can't change.`);
    type = sys.type;
  }
  const before = publishedTypes.get(key);
  if (before && before !== type) {
    problems.push(`"${label}" is already in use: its type can't change. Add a new question instead.`);
    type = before;
  }
  keys.add(key);

  const max = type === "info" ? LIMITS.infoText : LIMITS.label;
  if (!label) problems.push("Every question needs its text.");
  if (label.length > max) problems.push(`"${label.slice(0, 30)}...": the text is too long.`);
  const help = str(f.help);
  if (help.length > LIMITS.help) problems.push(`"${label}": the help text is too long.`);

  const field: FieldDef = { key, label: label.slice(0, max), type };
  if (help && type !== "info") field.help = help.slice(0, LIMITS.help);
  if (type !== "info" && (f.required === true || sys?.alwaysRequired)) field.required = true;
  if (type !== "info" && f.inList === true) field.inList = true;

  // A linked question (Car seat -> "Used in"): its answers are her records, filled when the list is read.
  if (hasOptions(type) && sys?.linked) field.options = [];
  else if (hasOptions(type)) {
    const optionsIn = Array.isArray(f.options) ? f.options : [];
    const optionKeys = new Set<string>();
    const options: FieldOption[] = [];
    for (const o of optionsIn.slice(0, LIMITS.options)) {
      if (!isRecord(o)) continue;
      const ok = str(o.key);
      const ol = str(o.label);
      if (!KEY_PATTERN.test(ok) || optionKeys.has(ok)) {
        problems.push(`"${label}": an answer has a wrong or repeated key.`);
        continue;
      }
      if (!ol) problems.push(`"${label}": every answer needs its text.`);
      optionKeys.add(ok);
      options.push({ key: ok, label: ol.slice(0, LIMITS.optionLabel) });
    }
    if (options.length === 0) problems.push(`"${label}": add at least one answer to choose from.`);
    if (optionsIn.length > LIMITS.options) problems.push(`"${label}": at most ${LIMITS.options} answers.`);
    field.options = options;
  }

  // Growth Plan (docs/base-growth-plan.md): the area of a rating, "offer a goal", and "In my plan" for a text question.
  if (type === "rating") {
    const qa = str(f.qa);
    if (qa) {
      if (QUALITY_AREAS.some((a) => a.key === qa)) field.qa = qa;
      else problems.push(`"${label}": the quality area is not valid.`);
    }
    if (f.offerGoal === true) field.offerGoal = true;
  }
  if ((type === "short_text" || type === "long_text") && f.inPlan === true) field.inPlan = true;

  // "Does it expire?": only a date; on the date, or a time after it (1 to 600 months, 1 to 50 years).
  if (type === "date" && isRecord(f.expires)) {
    const after = isRecord(f.expires.after) ? f.expires.after : null;
    if (!after) field.expires = {};
    else {
      const unit = after.unit === "years" ? "years" : after.unit === "months" ? "months" : null;
      const n = typeof after.n === "number" ? after.n : Number(after.n);
      if (!unit || !Number.isInteger(n) || n < 1 || n > (unit === "years" ? 50 : 600)) {
        problems.push(`"${label}": write how long it lasts (a whole number of months or years).`);
      } else field.expires = { after: { n, unit } };
    }
  }

  if (isRecord(f.showIf)) {
    const target = str(f.showIf.field);
    const equals = str(f.showIf.equals);
    if (target && equals) field.showIf = { field: target, equals };
  }
  return field;
}

/** The type of each question of a published design: those types are fixed from then on. */
export function typesOf(content: FormContent | null): Map<string, FieldType> {
  return new Map((content?.sections ?? []).flatMap((s) => s.fields).map((f) => [f.key, f.type]));
}

/** A design to save: the rules of the kind, and the types already published can't change. */
export function checkDesign(
  kindKey: string,
  raw: unknown,
  published: FormContent | null,
): { ok: true; content: FormContent } | { ok: false; error: string } {
  const kind = formKind(kindKey);
  if (!kind) return { ok: false, error: "This kind of form does not exist." };
  const { content, problems } = normalise(kind, raw, typesOf(published));
  if (problems.length > 0) return { ok: false, error: [...new Set(problems)].slice(0, 5).join(" ") };
  return { ok: true, content };
}

/** A design read from the database: never throws; what is wrong is left out. */
export function readContent(kind: FormKind, raw: unknown): FormContent {
  return normalise(kind, raw, new Map()).content;
}
