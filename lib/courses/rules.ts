import type { Block, Course, Lesson } from "./content";

// When a block, a lesson and a course count as done (docs/base-cursos.md, point 3). Pure, no I/O: the same rules for
// the screen and, later, for the server.

/** The lesson does not complete until this block is done. */
export function isRequired(block: Block): boolean {
  switch (block.kind) {
    case "video":
    case "question":
    case "reflection":
      return block.required || block.gate;
    case "acknowledge":
    case "continue":
    case "quiz":
      return true;
    default:
      return false;
  }
}

/** What comes after stays closed until this block is done. */
export function isGate(block: Block): boolean {
  switch (block.kind) {
    case "video":
    case "question":
    case "reflection":
    case "acknowledge":
    case "quiz":
      return block.gate;
    case "continue":
      return true;
    default:
      return false;
  }
}

/** The blocks that show, and how many wait behind the first gate still closed. */
export function openBlocks(blocks: Block[], done: ReadonlySet<string>): { open: Block[]; hidden: number } {
  const i = blocks.findIndex((b) => isGate(b) && !done.has(b.id));
  if (i < 0) return { open: blocks, hidden: 0 };
  return { open: blocks.slice(0, i + 1), hidden: blocks.length - i - 1 };
}

/** The steps of a lesson. A "Continue" button is not counted (it is only a way down), but it must be pressed. */
export function lessonSteps(lesson: Lesson, done: ReadonlySet<string>) {
  const required = lesson.blocks.filter(isRequired);
  const counted = required.filter((b) => b.kind !== "continue");
  return {
    total: counted.length,
    done: counted.filter((b) => done.has(b.id)).length,
    allDone: required.every((b) => done.has(b.id)),
    /** The first one still to do, to take the learner there. */
    next: required.find((b) => !done.has(b.id)) ?? null,
  };
}

export type FlatLesson = Lesson & { chapter: string; number: string };

/** Every lesson in reading order, with its number ("2.1") and its chapter. */
export function flatLessons(course: Course): FlatLesson[] {
  return course.chapters.flatMap((c, i) =>
    c.lessons.map((l, j) => ({ ...l, chapter: c.title, number: `${i + 1}.${j + 1}` })),
  );
}

/** Lessons that cannot be opened yet (only when the course goes in order). A completed lesson can always be read. */
export function lockedLessons(course: Course, completed: ReadonlySet<string>): Set<string> {
  const locked = new Set<string>();
  if (!course.inOrder) return locked;
  let blocked = false;
  for (const lesson of flatLessons(course)) {
    if (blocked && !completed.has(lesson.id)) locked.add(lesson.id);
    if (!completed.has(lesson.id)) blocked = true;
  }
  return locked;
}

export function coursePercent(course: Course, completed: ReadonlySet<string>): number {
  const lessons = flatLessons(course);
  if (!lessons.length) return 0;
  return Math.round((lessons.filter((l) => completed.has(l.id)).length / lessons.length) * 100);
}

/** Minutes of the lessons still to complete. */
export function minutesLeft(course: Course, completed: ReadonlySet<string>): number {
  return flatLessons(course).reduce((sum, l) => sum + (completed.has(l.id) ? 0 : l.minutes), 0);
}
