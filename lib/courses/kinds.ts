import type { Block, CourseContent, CourseKeys, Lesson, Question, QuestionMode, SimpleBlock } from "./content";

// The catalogue of blocks and how each one starts empty (docs/base-cursos.md, point 2). Pure, no I/O.

export type BlockKind = Block["kind"];

export const BLOCK_LABELS: Record<BlockKind, string> = {
  heading: "Heading",
  text: "Text",
  notice: "Notice",
  image: "Image",
  gallery: "Gallery",
  video: "Video",
  audio: "Audio",
  file: "File to download",
  link: "Link card",
  policy: "Policy",
  columns: "Two columns",
  accordion: "Accordion",
  tabs: "Tabs",
  divider: "Divider",
  question: "Question",
  reflection: "Reflection",
  acknowledge: "“I understand”",
  continue: "Continue gate",
  quiz: "Graded quiz",
};

export const BLOCK_GROUPS: { label: string; kinds: BlockKind[] }[] = [
  { label: "Text", kinds: ["heading", "text", "notice"] },
  { label: "Media", kinds: ["image", "gallery", "video", "audio", "file", "link", "policy"] },
  { label: "Layout", kinds: ["columns", "accordion", "tabs", "divider"] },
  { label: "Interactive", kinds: ["question", "reflection", "acknowledge", "continue", "quiz"] },
];

/** What fits inside a column. */
export const SIMPLE_KINDS: SimpleBlock["kind"][] = ["heading", "text", "notice", "image", "audio", "file", "link", "divider"];

export const newId = () => Math.random().toString(36).slice(2, 10).padEnd(8, "0");

const emptyDoc = () => ({ type: "doc" as const, content: [] });

export const TRUE_FALSE = () => [
  { id: "true", text: "True" },
  { id: "false", text: "False" },
];

export function newQuestion(mode: QuestionMode = "single"): Question {
  return {
    id: newId(),
    question: "",
    mode,
    choices: mode === "truefalse" ? TRUE_FALSE() : [{ id: newId(), text: "" }, { id: newId(), text: "" }],
  };
}

export function newBlock(kind: BlockKind): Block {
  const id = newId();
  switch (kind) {
    case "heading":
      return { id, kind, text: "" };
    case "text":
      return { id, kind, doc: emptyDoc() };
    case "notice":
      return { id, kind, tone: "info", doc: emptyDoc() };
    case "image":
      return { id, kind, width: "page", file: null, alt: "", caption: "" };
    case "gallery":
      return { id, kind, pictures: [] };
    case "video":
      return { id, kind, url: "", caption: "", required: false, gate: false };
    case "audio":
      return { id, kind, file: null, title: "" };
    case "file":
      return { id, kind, file: null, label: "" };
    case "link":
      return { id, kind, url: "", title: "", description: "" };
    case "divider":
      return { id, kind };
    case "policy":
      return { id, kind, policyId: "" };
    case "columns":
      return { id, kind, left: [], right: [] };
    case "accordion":
    case "tabs":
      return { id, kind, parts: [{ id: newId(), title: "", doc: emptyDoc() }, { id: newId(), title: "", doc: emptyDoc() }] };
    case "question":
      return { ...newQuestion(), id, kind, required: true, gate: false };
    case "reflection":
      return { id, kind, prompt: "", required: true, gate: false };
    case "acknowledge":
      return { id, kind, text: "", gate: false };
    case "continue":
      return { id, kind, label: "" };
    case "quiz":
      return { id, kind, title: "Final quiz", passMark: 80, gate: false, questions: [newQuestion()] };
  }
}

export const newLesson = (): Lesson => ({ id: newId(), title: "New lesson", minutes: 5, blocks: [] });

export const newCourseContent = (title: string): CourseContent => ({
  title,
  summary: "",
  cover: null,
  theme: "classic",
  inOrder: true,
  areas: [],
  chapters: [{ id: newId(), title: "Chapter 1", lessons: [newLesson()] }],
});

/** A course as the editor handles it: what everybody reads and, apart, the right answers. */
export type CourseDraft = { content: CourseContent; keys: CourseKeys };
