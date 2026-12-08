import type { RichDoc } from "@/lib/rich-text/doc";

// The content of a course (docs/base-cursos.md, "Motor de cursos nuevo"). Pure types, no I/O.
// Course -> chapters -> lessons. A lesson is ONE long page made of blocks, one after another; a quiz is just another block.
// The right answers are NOT here: they live apart (CourseKeys) and never reach the learner's browser.
// A new kind of block: add its type here, and TypeScript points at every place that must learn it (rules, view).

export type CourseTheme = "classic" | "warm" | "bold";

/** A file of the course (picture, audio, document). The link to see it is made when the course is read. */
export type CourseFile = { path: string; name: string };

type Base = { id: string };

/** For the blocks the learner does something with: the lesson waits for it, and a gate also hides what comes after. */
type Step = { required: boolean; gate: boolean };

export type HeadingBlock = Base & { kind: "heading"; text: string };
export type TextBlock = Base & { kind: "text"; doc: RichDoc };
export type NoticeBlock = Base & { kind: "notice"; tone: "info" | "important" | "warning"; doc: RichDoc };

export type Picture = { file: CourseFile | null; alt: string; caption: string };
export type ImageBlock = Base & Picture & { kind: "image"; width: "narrow" | "page" | "wide" };
export type GalleryBlock = Base & { kind: "gallery"; pictures: (Picture & Base)[] };

/** A YouTube or Vimeo link (Irene, 06/12/2026: the videos live there). */
export type VideoBlock = Base & Step & { kind: "video"; url: string; caption: string };
export type AudioBlock = Base & { kind: "audio"; file: CourseFile | null; title: string };
export type FileBlock = Base & { kind: "file"; file: CourseFile | null; label: string };
export type LinkBlock = Base & { kind: "link"; url: string; title: string; description: string };
export type DividerBlock = Base & { kind: "divider" };
/** A policy of the service (docs/base-cursos.md): it keeps WHICH one, never its text or version. */
export type PolicyBlock = Base & {
  kind: "policy";
  policyId: string;
  /** NQSphere courses: what the policy is about; each service sees its own (lib/courses/topics.ts). */
  topic?: string;
};
/** id of a policy -> its number and title today. */
export type PolicyLinks = Record<string, string>;

/** What fits inside a column: nothing the learner has to do. */
export type SimpleBlock =
  | HeadingBlock
  | TextBlock
  | NoticeBlock
  | ImageBlock
  | AudioBlock
  | FileBlock
  | LinkBlock
  | DividerBlock;

export type ColumnsBlock = Base & { kind: "columns"; left: SimpleBlock[]; right: SimpleBlock[] };

/** One part of an accordion or of tabs. */
export type Part = { id: string; title: string; doc: RichDoc };
export type AccordionBlock = Base & { kind: "accordion"; parts: Part[] };
export type TabsBlock = Base & { kind: "tabs"; parts: Part[] };

export type QuestionMode = "single" | "multiple" | "truefalse";
export type Choice = { id: string; text: string };
export type Question = { id: string; question: string; mode: QuestionMode; choices: Choice[] };

export type QuestionBlock = Question & Step & { kind: "question" };
export type ReflectionBlock = Base & Step & { kind: "reflection"; prompt: string };
/** "I understand": a box to tick, for policies. Always required. */
export type AcknowledgeBlock = Base & { kind: "acknowledge"; text: string; gate: boolean };
/** A button that opens the rest of the page. */
export type ContinueBlock = Base & { kind: "continue"; label: string };
/** The graded quiz. Always required; passMark is a percentage. */
export type QuizBlock = Base & { kind: "quiz"; title: string; passMark: number; gate: boolean; questions: Question[] };

export type Block =
  | SimpleBlock
  | GalleryBlock
  | VideoBlock
  | ColumnsBlock
  | AccordionBlock
  | TabsBlock
  | QuestionBlock
  | ReflectionBlock
  | AcknowledgeBlock
  | ContinueBlock
  | QuizBlock
  | PolicyBlock;

export type Lesson = { id: string; title: string; minutes: number; blocks: Block[] };
export type Chapter = { id: string; title: string; lessons: Lesson[] };

/** What a version of a course keeps (course_versions.content). */
export type CourseContent = {
  title: string;
  summary: string;
  /** The picture of the card, 16:9 (Irene, 07/11/2026). */
  cover: CourseFile | null;
  theme: CourseTheme;
  /** A lesson opens only when the ones before it are completed. */
  inOrder: boolean;
  /** Quality areas ("QA1".."QA7"), to match goals of a Growth Plan. */
  areas: string[];
  chapters: Chapter[];
};

export type Course = CourseContent & { id: string };

/** The right answer of one question. */
export type QuestionKey = { correct: string[]; explanation: string };
/** By question id (unique in the course). */
export type CourseKeys = Record<string, QuestionKey>;

/** What the server answers to one question. The explanation only comes with a right answer. */
export type CheckResult = { right: boolean; explanation: string } | { error: string };
/** What the server answers to a quiz. The explanations only come when it is passed. */
export type GradeResult =
  | { score: number; passed: boolean; right: Record<string, boolean>; explanations: Record<string, string> }
  | { error: string };

/** How the learner's page asks the server. The preview of the editor will pass its own. */
export type CourseApi = {
  checkQuestion: (courseId: string, questionId: string, picked: string[]) => Promise<CheckResult>;
  gradeQuiz: (courseId: string, blockId: string, answers: Record<string, string[]>) => Promise<GradeResult>;
};
