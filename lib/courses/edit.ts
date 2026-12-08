import type { Block, Chapter, Lesson, QuestionKey } from "./content";
import { newId, newLesson, type CourseDraft } from "./kinds";

// The changes the editor makes to a course. Pure: each one gives a new course and leaves the old one as it was, which
// is what makes undo possible. Keys of a deleted question stay until the course is cleaned on save, so undo brings
// the right answers back too.

const withChapters = (d: CourseDraft, chapters: Chapter[]): CourseDraft => ({ ...d, content: { ...d.content, chapters } });

export function moved<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

export function changeLesson(d: CourseDraft, lessonId: string, change: (l: Lesson) => Lesson): CourseDraft {
  return withChapters(
    d,
    d.content.chapters.map((c) => ({ ...c, lessons: c.lessons.map((l) => (l.id === lessonId ? change(l) : l)) })),
  );
}

const blocks = (d: CourseDraft, lessonId: string, change: (b: Block[]) => Block[]) =>
  changeLesson(d, lessonId, (l) => ({ ...l, blocks: change(l.blocks) }));

export const setBlock = (d: CourseDraft, lessonId: string, block: Block) =>
  blocks(d, lessonId, (list) => list.map((b) => (b.id === block.id ? block : b)));

export const insertBlock = (d: CourseDraft, lessonId: string, index: number, block: Block) =>
  blocks(d, lessonId, (list) => [...list.slice(0, index), block, ...list.slice(index)]);

export const removeBlock = (d: CourseDraft, lessonId: string, blockId: string) =>
  blocks(d, lessonId, (list) => list.filter((b) => b.id !== blockId));

export const moveBlock = (d: CourseDraft, lessonId: string, from: number, to: number) =>
  blocks(d, lessonId, (list) => moved(list, from, to));

export const setKey = (d: CourseDraft, questionId: string, key: QuestionKey): CourseDraft => ({
  ...d,
  keys: { ...d.keys, [questionId]: key },
});

/** A copy with new ids (and its right answers), so that progress and answers never mix the two. */
export function copyBlock(d: CourseDraft, block: Block): { copy: Block; keys: CourseDraft["keys"] } {
  const keys = { ...d.keys };
  const renew = <T extends { id: string }>(item: T): T => {
    const id = newId();
    if (keys[item.id]) keys[id] = keys[item.id];
    return { ...item, id };
  };
  const copy = renew(structuredClone(block));
  if (copy.kind === "gallery") copy.pictures = copy.pictures.map(renew);
  if (copy.kind === "accordion" || copy.kind === "tabs") copy.parts = copy.parts.map(renew);
  if (copy.kind === "quiz") copy.questions = copy.questions.map(renew);
  if (copy.kind === "columns") {
    copy.left = copy.left.map(renew);
    copy.right = copy.right.map(renew);
  }
  return { copy, keys };
}

export function duplicateBlock(d: CourseDraft, lessonId: string, blockId: string): CourseDraft {
  const lesson = d.content.chapters.flatMap((c) => c.lessons).find((l) => l.id === lessonId);
  const index = lesson?.blocks.findIndex((b) => b.id === blockId) ?? -1;
  if (!lesson || index < 0) return d;
  const { copy, keys } = copyBlock(d, lesson.blocks[index]);
  return insertBlock({ ...d, keys }, lessonId, index + 1, copy);
}

export const addChapter = (d: CourseDraft, lesson: Lesson = newLesson()) =>
  withChapters(d, [
    ...d.content.chapters,
    { id: newId(), title: `Chapter ${d.content.chapters.length + 1}`, lessons: [lesson] },
  ]);

export const renameChapter = (d: CourseDraft, chapterId: string, title: string) =>
  withChapters(d, d.content.chapters.map((c) => (c.id === chapterId ? { ...c, title } : c)));

export const moveChapter = (d: CourseDraft, from: number, to: number) => withChapters(d, moved(d.content.chapters, from, to));

export const removeChapter = (d: CourseDraft, chapterId: string) =>
  withChapters(d, d.content.chapters.filter((c) => c.id !== chapterId));

export const addLesson = (d: CourseDraft, chapterId: string, lesson: Lesson) =>
  withChapters(d, d.content.chapters.map((c) => (c.id === chapterId ? { ...c, lessons: [...c.lessons, lesson] } : c)));

export const removeLesson = (d: CourseDraft, lessonId: string) =>
  withChapters(d, d.content.chapters.map((c) => ({ ...c, lessons: c.lessons.filter((l) => l.id !== lessonId) })));

/** One place up or down; at the edge of its chapter it goes to the chapter next to it. */
export function moveLesson(d: CourseDraft, lessonId: string, by: -1 | 1): CourseDraft {
  const chapters = d.content.chapters.map((c) => ({ ...c, lessons: [...c.lessons] }));
  const ci = chapters.findIndex((c) => c.lessons.some((l) => l.id === lessonId));
  if (ci < 0) return d;
  const li = chapters[ci].lessons.findIndex((l) => l.id === lessonId);
  const target = li + by;
  if (target >= 0 && target < chapters[ci].lessons.length) {
    chapters[ci].lessons = moved(chapters[ci].lessons, li, target);
  } else {
    const other = chapters[ci + by];
    if (!other) return d;
    const [lesson] = chapters[ci].lessons.splice(li, 1);
    if (by < 0) other.lessons.push(lesson);
    else other.lessons.unshift(lesson);
  }
  return withChapters(d, chapters);
}
