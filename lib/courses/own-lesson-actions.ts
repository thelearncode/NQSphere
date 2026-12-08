"use server";

import { refresh } from "next/cache";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { AUTH } from "@/lib/auth/codes";
import { getCurrentUser, hasAuth } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { blockProblem } from "./clean";
import type { Lesson } from "./content";
import { BLOCK_LABELS } from "./kinds";
import { cleanOwnLesson } from "./own-lesson";
import { isCourseId } from "./scope";

/** The page a service adds at the end of a NQSphere course. With nothing in it, the page is taken away. */
export async function saveOwnLesson(courseId: string, lesson: Lesson): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!me?.service || !hasAuth(me, AUTH.PEOPLE_COURSES_MANAGE) || !isCourseId(String(courseId))) return fail("You can't do this.");
  if (JSON.stringify(lesson ?? {}).length > 200_000) return fail("The page is too long.");
  const clean = cleanOwnLesson(lesson);
  const supabase = await createClient();
  if (!clean) {
    const { error } = await supabase
      .from("course_service_lessons")
      .delete()
      .eq("course_id", courseId)
      .eq("service_id", me.service.id);
    if (error) return fail(`Could not save: ${error.message}`);
    refresh();
    return ok("Saved: this course has no page of yours.");
  }
  for (const block of clean.blocks) {
    const problem = blockProblem(block, {});
    if (problem) return fail(`${BLOCK_LABELS[block.kind]}: ${problem}.`);
  }
  const { error } = await supabase.from("course_service_lessons").upsert(
    { course_id: courseId, service_id: me.service.id, lesson: clean, updated_at: new Date().toISOString(), updated_by: me.id },
    { onConflict: "course_id,service_id" },
  );
  if (error) return fail(`Could not save: ${error.message}`);
  refresh();
  return ok("Saved. Your team sees it at the end of the course.");
}
