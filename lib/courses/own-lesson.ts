import { cleanCourse } from "./clean";
import type { Block, Course, Lesson } from "./content";
import type { BlockKind } from "./kinds";

// A service can end a NQSphere course with a page of its own ("here the nappies are changed so"): the NQSphere course
// stays as it is and the page is added when the course is read. No files and no questions in it. Pure.

export const OWN_KINDS: BlockKind[] = ["heading", "text", "notice", "link", "policy", "acknowledge", "divider"];

/** The ids of the page: fixed for the page, apart from the ones of the course, so the progress keeps them. */
export const OWN_LESSON_ID = "own-lesson";

/** What may be kept of it. null: nothing to show. */
export function cleanOwnLesson(raw: unknown): Lesson | null {
  const given = (raw && typeof raw === "object" ? raw : {}) as { title?: unknown; blocks?: unknown };
  // The gate of a course, for one page. No folder: a file would be dropped.
  const { content } = cleanCourse(
    { chapters: [{ id: "own-chapter", lessons: [{ ...given, id: OWN_LESSON_ID }] }] },
    {},
    "none/",
  );
  const lesson = content.chapters[0]?.lessons[0];
  if (!lesson) return null;
  const blocks = lesson.blocks.filter((b: Block) => OWN_KINDS.includes(b.kind));
  return blocks.length ? { ...lesson, id: OWN_LESSON_ID, title: lesson.title || "How we do it here", blocks } : null;
}

export function withOwnLesson(course: Course, lesson: Lesson | null, service: string): Course {
  if (!lesson) return course;
  return {
    ...course,
    chapters: [...course.chapters, { id: "own-chapter", title: `From ${service}`.slice(0, 120), lessons: [lesson] }],
  };
}
