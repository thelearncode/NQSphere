import type { Block, Course } from "./content";
import { flatLessons, lessonSteps } from "./rules";

// How far a person is in a course, and what of it the server believes (docs/base-cursos.md, point 6). Pure: the same
// shape in the browser and in the database; the rules of what counts run on the server.

export type CourseProgress = {
  /** Ids of the blocks done. */
  done: string[];
  /** Ids of the lessons completed. */
  completed: string[];
  /** The lesson they were reading. */
  lesson: string | null;
  /** Choices picked, by question id. */
  picked: Record<string, string[]>;
  /** What they wrote (reflections) and the explanations they already got, by block id. */
  texts: Record<string, string>;
  /** Best score of each quiz. */
  scores: Record<string, number>;
};

export const NO_PROGRESS: CourseProgress = { done: [], completed: [], lesson: null, picked: {}, texts: {}, scores: {} };

/** Adds without repeating. */
export const withId = (list: string[], id: string) => (list.includes(id) ? list : [...list, id]);

const isId = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.length <= 64;
const ids = (v: unknown) => (Array.isArray(v) ? [...new Set(v.filter(isId))].slice(0, 2000) : []);
const record = <T>(v: unknown, value: (x: unknown) => T | undefined): Record<string, T> => {
  if (!v || typeof v !== "object" || Array.isArray(v)) return {};
  const out: Record<string, T> = {};
  for (const [key, raw] of Object.entries(v).slice(0, 500)) {
    const clean = value(raw);
    if (isId(key) && clean !== undefined) out[key] = clean;
  }
  return out;
};

/** Whatever came (from the browser or the database), in the shape above and of a reasonable size. */
export function cleanProgress(raw: unknown): CourseProgress {
  const v = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    done: ids(v.done),
    completed: ids(v.completed),
    lesson: isId(v.lesson) ? v.lesson : null,
    picked: record(v.picked, (x) => (Array.isArray(x) ? ids(x).slice(0, 20) : undefined)),
    texts: record(v.texts, (x) => (typeof x === "string" ? x.slice(0, 5000) : undefined)),
    scores: record(v.scores, (x) => (typeof x === "number" && x >= 0 && x <= 100 ? Math.floor(x) : undefined)),
  };
}

const blocksOf = (course: Course): Map<string, Block> =>
  new Map(flatLessons(course).flatMap((l) => l.blocks).map((b) => [b.id, b]));

/**
 * What the browser sends, added to what the server had. Nothing is ever taken away (two devices add up).
 * The browser is not believed about right answers: questions and quizzes are marked done by the server only
 * (recordQuestion, recordQuiz), and a lesson only completes when what it requires is done.
 */
export function mergeProgress(course: Course, stored: CourseProgress, incoming: CourseProgress): CourseProgress {
  const blocks = blocksOf(course);
  const texts = { ...stored.texts, ...incoming.texts };
  const claimed = incoming.done.filter((id) => {
    const block = blocks.get(id);
    if (!block || block.kind === "question" || block.kind === "quiz") return false;
    return block.kind !== "reflection" || Boolean(texts[id]?.trim());
  });
  const done = [...new Set([...stored.done, ...claimed])].filter((id) => blocks.has(id));
  const doneSet = new Set(done);
  const lessons = flatLessons(course);
  const completed = lessons
    .filter((l) => stored.completed.includes(l.id) || (incoming.completed.includes(l.id) && lessonSteps(l, doneSet).allDone))
    .map((l) => l.id);
  return {
    done,
    completed,
    lesson: lessons.some((l) => l.id === incoming.lesson) ? incoming.lesson : stored.lesson,
    picked: { ...stored.picked, ...incoming.picked },
    texts,
    scores: stored.scores,
  };
}

/** A question answered right (the server marked it). */
export const recordQuestion = (p: CourseProgress, questionId: string, picked: string[]): CourseProgress => ({
  ...p,
  done: withId(p.done, questionId),
  picked: { ...p.picked, [questionId]: picked },
});

/** A quiz marked by the server: the best score stays; passing it does the step. */
export const recordQuiz = (p: CourseProgress, blockId: string, score: number, passed: boolean): CourseProgress => ({
  ...p,
  done: passed ? withId(p.done, blockId) : p.done,
  scores: { ...p.scores, [blockId]: Math.max(score, p.scores[blockId] ?? 0) },
});

/** The course is completed when every one of its lessons is. */
export function isFinished(course: Course, progress: CourseProgress): boolean {
  const lessons = flatLessons(course);
  return lessons.length > 0 && lessons.every((l) => progress.completed.includes(l.id));
}
