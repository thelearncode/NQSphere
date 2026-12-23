import { AU_STATES } from "@/lib/address-lookup/au-states";
import { ageConditionMet, localToday } from "@/lib/forms/dates";
import { parseTable } from "@/lib/forms/table";
import {
  MAX_FILES_PER_FIELD,
  MAX_FILE_BYTES,
  PHOTO_TYPES,
  type AddressAnswer,
  type AnswerValue,
  type Answers,
  type FieldDef,
  type FileAnswer,
  type FormContent,
  type FormContext,
  type SectionDef,
  RATING_OPTIONS,
} from "@/lib/forms/types";

// The answers of a record against its design. The same rules in the sheet (to show and hide questions) and on the
// server (to check what is saved).

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[0-9+()\-\s]{3,30}$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const LIMIT = { short: 300, long: 5000, address: 200 } as const;

export const sectionShows = (section: SectionDef, ctx: FormContext) =>
  !section.roles?.length || (ctx.roles ?? []).some((r) => section.roles?.includes(r));

export function isEmpty(value: AnswerValue | undefined): boolean {
  if (value === undefined || value === null || value === "") return true;
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === "object") return !value.line1 && !value.suburb && !value.postcode;
  return false;
}

/** The keys of the questions that show with these answers: their section shows and their "Show only if" is met. */
export function visibleKeys(content: FormContent, answers: Answers, ctx: FormContext): Set<string> {
  const byKey = new Map<string, { field: FieldDef; section: SectionDef }>();
  for (const section of content.sections) for (const field of section.fields) byKey.set(field.key, { field, section });
  const memo = new Map<string, boolean>();
  const today = ctx.today ?? localToday();
  const shows = (key: string, seen: Set<string>): boolean => {
    const known = memo.get(key);
    if (known !== undefined) return known;
    const item = byKey.get(key);
    if (!item || seen.has(key)) return false;
    let result = sectionShows(item.section, ctx);
    const cond = item.field.showIf;
    if (result && cond) {
      const answer = answers[cond.field];
      // A date asks for an age ("18 or older": docs/base-other-adults.md); the rest, one answer.
      const met =
        byKey.get(cond.field)?.field.type === "date"
          ? ageConditionMet(answer, cond.equals, today)
          : typeof answer === "string" && answer === cond.equals;
      result = shows(cond.field, new Set([...seen, key])) && met;
    }
    memo.set(key, result);
    return result;
  };
  return new Set([...byKey.keys()].filter((k) => shows(k, new Set())));
}

type Parsed = { value?: AnswerValue; error?: string };

function parseAddress(raw: unknown): Parsed {
  if (typeof raw !== "object" || raw === null) return {};
  const r = raw as Record<string, unknown>;
  const s = (k: string) => (typeof r[k] === "string" ? (r[k] as string).trim().slice(0, LIMIT.address) : "");
  const a: AddressAnswer = {
    line1: s("line1"),
    suburb: s("suburb"),
    state: s("state"),
    postcode: s("postcode"),
    source: s("source"),
    sourceId: s("sourceId"),
  };
  if (!a.line1 && !a.suburb && !a.postcode) return {};
  if (!a.line1 || !a.suburb || !a.state || !a.postcode) return { error: "complete the street, suburb, state and postcode" };
  if (!(AU_STATES as readonly string[]).includes(a.state)) return { error: "choose the state" };
  if (!/^\d{4}$/.test(a.postcode)) return { error: "the postcode has 4 digits" };
  return { value: a };
}

function parseFiles(raw: unknown, serviceId: string, onlyPhotos = false): Parsed {
  if (!Array.isArray(raw)) return {};
  if (raw.length > MAX_FILES_PER_FIELD) return { error: `at most ${MAX_FILES_PER_FIELD} files` };
  const files: FileAnswer[] = [];
  for (const f of raw) {
    if (typeof f !== "object" || f === null) return { error: "a file is not valid" };
    const r = f as Record<string, unknown>;
    const path = typeof r.path === "string" ? r.path : "";
    // A file of this service only, uploaded to the bucket of the forms (lib/forms/files.ts).
    if (!path.startsWith(`${serviceId}/`) || path.includes("..") || path.length > 400) return { error: "a file is not valid" };
    const size = typeof r.size === "number" && r.size >= 0 ? r.size : 0;
    if (size > MAX_FILE_BYTES) return { error: "a file is too big" };
    if (onlyPhotos && !PHOTO_TYPES.includes(typeof r.type === "string" ? r.type : "")) {
      return { error: "only photos (JPEG, PNG or WebP)" };
    }
    files.push({
      path,
      name: (typeof r.name === "string" ? r.name : "file").slice(0, 200),
      size,
      type: (typeof r.type === "string" ? r.type : "").slice(0, 100),
    });
  }
  return files.length ? { value: files } : {};
}

function parse(field: FieldDef, raw: unknown, serviceId: string): Parsed {
  if (raw === undefined || raw === null) return {};
  const text = typeof raw === "string" ? raw.trim() : null;
  switch (field.type) {
    case "info":
      return {};
    case "short_text":
      if (text === null) return { error: "not valid" };
      return text.length > LIMIT.short ? { error: "too long" } : text ? { value: text } : {};
    case "long_text":
      if (text === null) return { error: "not valid" };
      return text.length > LIMIT.long ? { error: "too long" } : text ? { value: text } : {};
    case "number": {
      if (raw === "" || text === "") return {};
      const n = typeof raw === "number" ? raw : Number(text);
      return Number.isFinite(n) ? { value: n } : { error: "write a number" };
    }
    case "date":
      if (!text) return {};
      return DATE_PATTERN.test(text) && !Number.isNaN(Date.parse(text)) ? { value: text } : { error: "not a valid date" };
    case "yes_no":
      if (!text) return {};
      return text === "yes" || text === "no" ? { value: text } : { error: "choose Yes or No" };
    case "agree":
      // Ticked = "yes"; not ticked = no answer (so "required" means it must be ticked).
      if (!text) return {};
      return text === "yes" ? { value: text } : { error: "tick it or leave it" };
    case "rating":
      if (!text) return {};
      return RATING_OPTIONS.some((o) => o.key === text) ? { value: text } : { error: "choose Improving, Satisfactory or Outstanding" };
    case "choice":
      if (!text) return {};
      return (field.options ?? []).some((o) => o.key === text) ? { value: text } : { error: "choose one of the answers" };
    case "choices": {
      if (!Array.isArray(raw)) return {};
      const keys = new Set((field.options ?? []).map((o) => o.key));
      const picked = [...new Set(raw.filter((v): v is string => typeof v === "string" && keys.has(v)))];
      return picked.length ? { value: picked } : {};
    }
    case "times": {
      if (!Array.isArray(raw)) return {};
      const times = [...new Set(raw.filter((v): v is string => typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v)))].sort();
      return times.length ? { value: times } : {};
    }
    case "phone":
      if (!text) return {};
      return PHONE_PATTERN.test(text) ? { value: text } : { error: "not a valid phone number" };
    case "email":
      if (!text) return {};
      return EMAIL_PATTERN.test(text) && text.length <= 200 ? { value: text.toLowerCase() } : { error: "not a valid email" };
    case "address":
      return parseAddress(raw);
    case "files":
      return parseFiles(raw, serviceId);
    case "photos":
      return parseFiles(raw, serviceId, true);
    case "table": {
      const { value, error } = parseTable(field, raw);
      return error ? { error } : { value };
    }
  }
}

/**
 * What the sheet sends, checked against the design: each answer of its type, the visible required questions answered.
 * Returns only the answers of the questions of the design; the caller keeps the answers of questions the design no
 * longer has (removing a question never deletes answers).
 */
export function checkAnswers(
  content: FormContent,
  raw: unknown,
  ctx: FormContext,
  serviceId: string,
): { ok: true; answers: Answers } | { ok: false; error: string } {
  const input = typeof raw === "object" && raw !== null && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const answers: Answers = {};
  for (const section of content.sections) {
    for (const field of section.fields) {
      const { value, error } = parse(field, input[field.key], serviceId);
      if (error) return { ok: false, error: `"${field.label}": ${error}.` };
      if (value !== undefined) answers[field.key] = value;
    }
  }
  const visible = visibleKeys(content, answers, ctx);
  for (const section of content.sections) {
    for (const field of section.fields) {
      // The date of a file (withFile) is needed once the file is there, unless that file may have none.
      const needed = field.required || Boolean(field.withFile && !field.withFileOptional && !isEmpty(answers[field.withFile]));
      if (needed && visible.has(field.key) && isEmpty(answers[field.key])) {
        return { ok: false, error: field.type === "agree" ? `Tick "${field.label}"` : `Answer "${field.label}".` };
      }
    }
  }
  return { ok: true, answers };
}

/** The keys of every question of a design. */
export const designKeys = (content: FormContent) => new Set(content.sections.flatMap((s) => s.fields.map((f) => f.key)));

/** An answer as text (lists, view mode). Dates come as YYYY-MM-DD: the screen formats them. */
export function answerText(field: FieldDef, value: AnswerValue | undefined): string {
  if (isEmpty(value)) return "";
  switch (field.type) {
    case "yes_no":
      return value === "yes" ? "Yes" : "No";
    case "agree":
      return value === "yes" ? "Agreed" : "";
    case "rating":
      return RATING_OPTIONS.find((o) => o.key === value)?.label ?? "";
    case "choice":
      return field.options?.find((o) => o.key === value)?.label ?? "";
    case "choices":
      return Array.isArray(value)
        ? (value as string[]).map((k) => field.options?.find((o) => o.key === k)?.label).filter(Boolean).join(", ")
        : "";
    case "times":
      return Array.isArray(value) ? (value as string[]).join(", ") : "";
    case "table":
      return Array.isArray(value) ? `${value.length} row${value.length === 1 ? "" : "s"}` : "";
    case "address": {
      const a = value as AddressAnswer;
      return [a.line1, [a.suburb, a.state, a.postcode].filter(Boolean).join(" ")].filter(Boolean).join(", ");
    }
    case "files":
      return Array.isArray(value) ? `${value.length} file${value.length === 1 ? "" : "s"}` : "";
    case "photos":
      return Array.isArray(value) ? `${value.length} photo${value.length === 1 ? "" : "s"}` : "";
    default:
      return String(value);
  }
}

/**
 * The questions that are columns of a list of records (her animals, her devices) and of its report: the ones marked
 * "Show in the list" in the design of the service; if none is marked, the first three (docs/base-animals.md). Never
 * text to read, ticks to agree, files or photos. skip: the questions already shown (the name).
 */
export function listFields(content: FormContent, skip: string[]): FieldDef[] {
  const fields = content.sections
    .flatMap((s) => s.fields)
    .filter((f) => !["info", "agree", "files", "photos", "table"].includes(f.type) && !skip.includes(f.key));
  const marked = fields.filter((f) => f.inList);
  return marked.length ? marked : fields.slice(0, 3);
}

/** The name of a record of a list: its name question, or first and last name (Other Adults). */
export function recordName(answers: Answers, nameKey: string, lastNameKey?: string): string {
  const part = (k: string | undefined) => (k && typeof answers[k] === "string" ? (answers[k] as string).trim() : "");
  return [part(nameKey), part(lastNameKey)].filter(Boolean).join(" ");
}
