"use server";

import { refresh } from "next/cache";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { timeZoneOf } from "@/lib/auth/current-user";
import { todayIn } from "@/lib/time-zones";
import type { CheckResult, GradeResult } from "./content";
import { keysOf, record, startAgain, taking } from "./learn";
import { markCourseQuiz, markQuestion } from "./mark";
import { cleanPicked } from "./grade";
import { cleanProgress, mergeProgress, recordQuestion, recordQuiz } from "./progress-data";
import { courseRules } from "./source";
import { standingOf } from "./standing";

// What the learner's page asks the server (docs/base-cursos.md). The right answers stay here.

const NOT_ALLOWED = { error: "You can't open this course." };
const NOT_SAVED = "Your progress could not be saved. Try again.";
// Not the learner's fault: the reason is in the server's log (learn.ts, keysOf).
const NO_ANSWERS = { error: "This question can't be marked right now. Tell your administrator." };

export async function saveProgress(
  courseId: string,
  progress: unknown,
): Promise<{ certificate: string | null; error?: undefined } | { error: string }> {
  const t = await taking(courseId);
  if (!t) return NOT_ALLOWED;
  try {
    const sent = cleanProgress(progress);
    return { certificate: await record(t, (course, now) => mergeProgress(course, now, sent)) };
  } catch (error) {
    console.error("Could not save the progress:", error);
    return { error: NOT_SAVED };
  }
}

export async function checkQuestion(courseId: string, questionId: string, picked: string[]): Promise<CheckResult> {
  const t = await taking(courseId);
  if (!t) return NOT_ALLOWED;
  const keys = await keysOf(t);
  if (!keys) return NO_ANSWERS;
  const result = markQuestion(t.course, keys, String(questionId), picked);
  if (!("error" in result) && result.right) {
    const block = t.course.chapters
      .flatMap((c) => c.lessons)
      .flatMap((l) => l.blocks)
      .find((b) => b.id === questionId);
    if (block?.kind === "question") {
      const choices = cleanPicked(block, picked);
      try {
        await record(t, (_, now) => recordQuestion(now, block.id, choices));
      } catch (error) {
        console.error("Could not save the answer:", error);
        return { error: NOT_SAVED };
      }
    }
  }
  return result;
}

export async function gradeQuiz(
  courseId: string,
  blockId: string,
  answers: Record<string, string[]>,
): Promise<GradeResult> {
  const t = await taking(courseId);
  if (!t) return NOT_ALLOWED;
  const keys = await keysOf(t);
  if (!keys) return NO_ANSWERS;
  const result = markCourseQuiz(t.course, keys, String(blockId), answers);
  if (!("error" in result)) {
    try {
      await record(t, (_, now) => recordQuiz(now, String(blockId), result.score, result.passed));
    } catch (error) {
      console.error("Could not save the quiz:", error);
      return { error: NOT_SAVED };
    }
  }
  return result;
}

export async function retakeCourse(courseId: string): Promise<ActionResult> {
  const t = await taking(courseId);
  if (!t || !t.last) return fail(NOT_ALLOWED.error);
  if (!t.open) {
    const rules = (await courseRules([courseId])).get(courseId);
    if (!standingOf([t.last], rules?.renewalMonths ?? null, todayIn(timeZoneOf(t.me)), rules?.daysBefore).mayRenew) {
      return fail("It is not time to take it again yet.");
    }
    try {
      await startAgain(t);
    } catch (error) {
      console.error("Could not start the course again:", error);
      return fail("Could not start it again.");
    }
  }
  refresh();
  return ok("Started.");
}
