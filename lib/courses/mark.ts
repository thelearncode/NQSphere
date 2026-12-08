import "server-only";
import type { CheckResult, Course, CourseKeys, GradeResult, Question } from "./content";
import { cleanPicked, isRight, markQuiz } from "./grade";

// The answer to one question or to a quiz, from a course and its keys. Without any check of who asks: the caller does
// that (lib/courses/actions.ts).

export function markQuestion(course: Course, keys: CourseKeys, questionId: string, picked: unknown): CheckResult {
  const block = course.chapters
    .flatMap((c) => c.lessons)
    .flatMap((l) => l.blocks)
    .find((b) => b.kind === "question" && b.id === questionId);
  const key = keys[questionId];
  if (!block || block.kind !== "question" || !key) return { error: "Question not found." };
  const right = isRight(key.correct, cleanPicked(block, picked));
  return { right, explanation: right ? key.explanation : "" };
}

export function markCourseQuiz(course: Course, keys: CourseKeys, blockId: string, answers: unknown): GradeResult {
  const block = course.chapters
    .flatMap((c) => c.lessons)
    .flatMap((l) => l.blocks)
    .find((b) => b.kind === "quiz" && b.id === blockId);
  if (!block || block.kind !== "quiz") return { error: "Quiz not found." };
  const result = markQuiz(block.questions, keys, answers, block.passMark);
  const explanations: Record<string, string> = {};
  if (result.passed) {
    block.questions.forEach((q: Question) => {
      explanations[q.id] = keys[q.id]?.explanation ?? "";
    });
  }
  return { ...result, explanations };
}
