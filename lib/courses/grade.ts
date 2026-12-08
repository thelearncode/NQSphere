import type { CourseKeys, Question } from "./content";

// Marking the answers. Pure; it runs on the server, where the keys are (docs/base-cursos.md, point 6).

/** What the browser sent, cleaned: only choices of the question, and one only unless it takes several. */
export function cleanPicked(question: Question, raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const known = new Set(question.choices.map((c) => c.id));
  const picked = [...new Set(raw.filter((v): v is string => typeof v === "string" && known.has(v)))];
  return question.mode === "multiple" ? picked : picked.slice(0, 1);
}

/** Right when exactly the correct choices are picked. */
export function isRight(correct: string[], picked: string[]): boolean {
  return correct.length > 0 && correct.length === picked.length && correct.every((c) => picked.includes(c));
}

export function markQuiz(questions: Question[], keys: CourseKeys, answers: unknown, passMark: number) {
  const given = (answers && typeof answers === "object" ? answers : {}) as Record<string, unknown>;
  const right: Record<string, boolean> = {};
  for (const q of questions) right[q.id] = isRight(keys[q.id]?.correct ?? [], cleanPicked(q, given[q.id]));
  const count = Object.values(right).filter(Boolean).length;
  // Rounded down: 79.9% does not pass an 80% mark.
  const score = questions.length ? Math.floor((count / questions.length) * 100) : 0;
  return { score, passed: questions.length > 0 && score >= passMark, right };
}
