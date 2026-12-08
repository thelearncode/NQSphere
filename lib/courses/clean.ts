import { cleanDoc, safeHref, type RichDoc } from "@/lib/rich-text/doc";
import { isCourseId } from "./scope";
import type { Block, Choice, CourseContent, CourseFile, CourseKeys, Picture, Question, SimpleBlock } from "./content";
import { BLOCK_LABELS, newId, SIMPLE_KINDS, TRUE_FALSE, type CourseDraft } from "./kinds";
import { videoSource } from "./video";

// The gate of everything about a course (docs/base-cursos.md, point 6). Pure, no I/O.
// cleanCourse: what may be kept (on save, and again on read: never trust what is in the table). It is tolerant: a block
// half filled in stays as it is, because a draft is saved while it is written.
// publishProblems: what has to be fixed before learners can see it. The editor and the server use the same function.

export const QUALITY_AREAS = ["QA1", "QA2", "QA3", "QA4", "QA5", "QA6", "QA7"];
/** A course goes to the server in one piece (Next takes 1 MB per call): this leaves room. */
export const COURSE_MAX_BYTES = 900_000;
const MAX = { chapters: 30, lessons: 40, blocks: 100, choices: 10, parts: 12, pictures: 12, questions: 40, column: 12 };

type Raw = Record<string, unknown>;
const obj = (v: unknown): Raw => (v && typeof v === "object" && !Array.isArray(v) ? (v as Raw) : {});
const list = (v: unknown, max: number): Raw[] => (Array.isArray(v) ? v.slice(0, max).map(obj) : []);
const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
const bool = (v: unknown) => v === true;
const int = (v: unknown, min: number, max: number, fallback: number) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};
const oneOf = <T extends string>(v: unknown, options: readonly T[], fallback: T): T =>
  options.includes(v as T) ? (v as T) : fallback;

/**
 * `folder` is the course's own folder in the bucket: a file anywhere else is dropped, so a course can never point at
 * (and get a signed link of) a file of another course, menu or service.
 */
export function cleanCourse(rawContent: unknown, rawKeys: unknown, folder: string): CourseDraft {
  const used = new Set<string>();
  const idOf = (v: unknown) => {
    let id = typeof v === "string" && /^[A-Za-z0-9_-]{1,40}$/.test(v) ? v : newId();
    while (used.has(id)) id = newId();
    used.add(id);
    return id;
  };
  const file = (v: unknown): CourseFile | null => {
    const path = obj(v).path;
    if (typeof path !== "string" || !path.startsWith(folder) || path.includes("..")) return null;
    return { path, name: str(obj(v).name, 200) || "file" };
  };
  const doc = (v: unknown): RichDoc => cleanDoc(v, folder).doc;
  const picture = (b: Raw): Picture => ({ file: file(b.file), alt: str(b.alt, 200), caption: str(b.caption, 300) });
  const keys: CourseKeys = {};
  const given = obj(rawKeys);

  /** `from` is the id the keys came with (it differs when a repeated id had to be changed). */
  const question = (q: Raw, id: string): Question => {
    const mode = oneOf(q.mode, ["single", "multiple", "truefalse"] as const, "single");
    const seen = new Set<string>();
    const choices: Choice[] =
      mode === "truefalse"
        ? TRUE_FALSE()
        : list(q.choices, MAX.choices).map((c) => {
            let choice = typeof c.id === "string" && /^[A-Za-z0-9_-]{1,40}$/.test(c.id) ? c.id : newId();
            while (seen.has(choice)) choice = newId();
            seen.add(choice);
            return { id: choice, text: str(c.text, 500) };
          });
    const key = obj(given[String(q.id)]);
    const known = new Set(choices.map((c) => c.id));
    const correct = Array.isArray(key.correct)
      ? [...new Set(key.correct.filter((c): c is string => typeof c === "string" && known.has(c)))]
      : [];
    keys[id] = { correct: mode === "multiple" ? correct : correct.slice(0, 1), explanation: str(key.explanation, 1000) };
    return { id, question: str(q.question, 500), mode, choices };
  };

  const simple = (b: Raw, id: string): SimpleBlock | null => {
    switch (b.kind) {
      case "heading":
        return { id, kind: "heading", text: str(b.text, 200) };
      case "text":
        return { id, kind: "text", doc: doc(b.doc) };
      case "notice":
        return { id, kind: "notice", tone: oneOf(b.tone, ["info", "important", "warning"] as const, "info"), doc: doc(b.doc) };
      case "image":
        return { id, kind: "image", width: oneOf(b.width, ["narrow", "page", "wide"] as const, "page"), ...picture(b) };
      case "audio":
        return { id, kind: "audio", file: file(b.file), title: str(b.title, 200) };
      case "file":
        return { id, kind: "file", file: file(b.file), label: str(b.label, 200) };
      case "link":
        return { id, kind: "link", url: str(b.url, 2000), title: str(b.title, 200), description: str(b.description, 300) };
      case "divider":
        return { id, kind: "divider" };
      default:
        return null;
    }
  };

  const column = (v: unknown) =>
    list(v, MAX.column)
      .filter((b) => (SIMPLE_KINDS as string[]).includes(String(b.kind)))
      .map((b) => simple(b, idOf(b.id)))
      .filter((b): b is SimpleBlock => b !== null);

  const block = (b: Raw): Block | null => {
    if (typeof b.kind !== "string" || !Object.hasOwn(BLOCK_LABELS, b.kind)) return null;
    const id = idOf(b.id);
    const step = { required: bool(b.required), gate: bool(b.gate) };
    switch (b.kind) {
      case "gallery":
        return { id, kind: "gallery", pictures: list(b.pictures, MAX.pictures).map((p) => ({ id: idOf(p.id), ...picture(p) })) };
      case "video":
        return { id, kind: "video", url: str(b.url, 2000), caption: str(b.caption, 300), ...step };
      case "columns":
        return { id, kind: "columns", left: column(b.left), right: column(b.right) };
      case "accordion":
      case "tabs":
        return {
          id,
          kind: b.kind,
          parts: list(b.parts, MAX.parts).map((p) => ({ id: idOf(p.id), title: str(p.title, 200), doc: doc(p.doc) })),
        };
      case "question":
        return { ...question(b, id), kind: "question", ...step };
      case "reflection":
        return { id, kind: "reflection", prompt: str(b.prompt, 1000), ...step };
      case "acknowledge":
        return { id, kind: "acknowledge", text: str(b.text, 1000), gate: step.gate };
      case "continue":
        return { id, kind: "continue", label: str(b.label, 80) };
      case "policy": {
        const policyId = str(b.policyId, 36);
        const topic = str(b.topic, 120);
        return { id, kind: "policy", policyId: isCourseId(policyId) ? policyId : "", ...(topic ? { topic } : {}) };
      }
      case "quiz":
        return {
          id,
          kind: "quiz",
          title: str(b.title, 200),
          passMark: int(b.passMark, 1, 100, 80),
          gate: step.gate,
          questions: list(b.questions, MAX.questions).map((q) => question(q, idOf(q.id))),
        };
      default:
        return simple(b, id);
    }
  };

  const c = obj(rawContent);
  const content: CourseContent = {
    title: str(c.title, 120),
    summary: str(c.summary, 300),
    cover: file(c.cover),
    theme: oneOf(c.theme, ["classic", "warm", "bold"] as const, "classic"),
    inOrder: bool(c.inOrder),
    areas: QUALITY_AREAS.filter((a) => Array.isArray(c.areas) && c.areas.includes(a)),
    chapters: list(c.chapters, MAX.chapters).map((chapter) => ({
      id: idOf(chapter.id),
      title: str(chapter.title, 120),
      lessons: list(chapter.lessons, MAX.lessons).map((lesson) => ({
        id: idOf(lesson.id),
        title: str(lesson.title, 120),
        minutes: int(lesson.minutes, 1, 600, 5),
        blocks: list(lesson.blocks, MAX.blocks)
          .map(block)
          .filter((b): b is Block => b !== null),
      })),
    })),
  };
  return { content, keys };
}

/** The places in the bucket the course uses (to sign their links). */
export function filePaths(content: CourseContent): string[] {
  const paths: string[] = [];
  const add = (f: CourseFile | null) => f && paths.push(f.path);
  const walk = (b: Block) => {
    if (b.kind === "image" || b.kind === "audio" || b.kind === "file") add(b.file);
    if (b.kind === "gallery") b.pictures.forEach((p) => add(p.file));
    if (b.kind === "columns") [...b.left, ...b.right].forEach(walk);
  };
  add(content.cover);
  content.chapters.forEach((c) => c.lessons.forEach((l) => l.blocks.forEach(walk)));
  return paths;
}

export type Problem = { message: string; lessonId?: string; blockId?: string };

const empty = (text: string) => !text.trim();

function questionProblem(q: Question, keys: CourseKeys): string | null {
  if (empty(q.question)) return "write the question";
  if (q.choices.length < 2) return "add at least two answers";
  if (q.choices.some((c) => empty(c.text))) return "there is an empty answer";
  if (!keys[q.id]?.correct.length) return "mark the right answer";
  return null;
}

/** What a block still needs, or null when it is complete. */
export function blockProblem(b: Block, keys: CourseKeys): string | null {
  switch (b.kind) {
    case "heading":
      return empty(b.text) ? "write the heading" : null;
    case "text":
    case "notice":
      return b.doc.content.length ? null : "write the text";
    case "image":
      return !b.file ? "choose a photo" : empty(b.alt) ? "describe the photo" : null;
    case "gallery":
      if (!b.pictures.length) return "add photos";
      return b.pictures.some((p) => !p.file || empty(p.alt)) ? "describe every photo" : null;
    case "video":
      return videoSource(b.url) ? null : "paste a YouTube or Vimeo link";
    case "audio":
      return b.file ? null : "choose a sound file";
    case "file":
      return b.file ? null : "choose a file";
    case "link":
      return !safeHref(b.url) ? "write an address that starts with https://" : empty(b.title) ? "give the link a title" : null;
    case "divider":
    case "continue":
      return null;
    case "columns": {
      const inside = [...b.left, ...b.right];
      if (!inside.length) return "add something to the columns";
      return inside.map((x) => blockProblem(x, keys)).find((p) => p !== null) ?? null;
    }
    case "accordion":
    case "tabs":
      if (!b.parts.length) return "add a part";
      return b.parts.some((p) => empty(p.title) || !p.doc.content.length) ? "every part needs a title and a text" : null;
    case "question":
      return questionProblem(b, keys);
    case "reflection":
      return empty(b.prompt) ? "write what to reflect on" : null;
    case "acknowledge":
      return empty(b.text) ? "write what they confirm" : null;
    case "policy":
      return b.policyId || b.topic?.trim() ? null : "choose a policy";
    case "quiz": {
      if (!b.questions.length) return "add a question";
      const i = b.questions.findIndex((q) => questionProblem(q, keys));
      return i < 0 ? null : `question ${i + 1}: ${questionProblem(b.questions[i], keys)}`;
    }
  }
}

export function publishProblems({ content, keys }: CourseDraft): Problem[] {
  const problems: Problem[] = [];
  if (empty(content.title)) problems.push({ message: "The course needs a title." });
  if (!content.chapters.some((c) => c.lessons.length)) problems.push({ message: "The course needs at least one lesson." });
  content.chapters.forEach((chapter, i) => {
    if (empty(chapter.title)) problems.push({ message: `Chapter ${i + 1} needs a title.` });
    if (!chapter.lessons.length) problems.push({ message: `Chapter ${i + 1} has no lessons.` });
    chapter.lessons.forEach((lesson, j) => {
      const where = `Lesson ${i + 1}.${j + 1}`;
      if (empty(lesson.title)) problems.push({ message: `${where} needs a title.`, lessonId: lesson.id });
      if (!lesson.blocks.length) problems.push({ message: `${where} is empty.`, lessonId: lesson.id });
      for (const b of lesson.blocks) {
        const problem = blockProblem(b, keys);
        if (problem) problems.push({ message: `${where}, ${BLOCK_LABELS[b.kind]}: ${problem}.`, lessonId: lesson.id, blockId: b.id });
      }
    });
  });
  return problems;
}
