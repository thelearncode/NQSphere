"use server";

import { refresh } from "next/cache";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { getCurrentUser, hasAuth } from "@/lib/auth/current-user";
import { removePaths } from "@/lib/files/sign";
import { createClient } from "@/lib/supabase/server";
import { cleanCourse, COURSE_MAX_BYTES, filePaths, publishProblems, type Problem } from "./clean";
import type { CheckResult, GradeResult } from "./content";
import { newCourseContent } from "./kinds";
import { mayEditCourse, readForEdit } from "./manage-read";
import { markCourseQuiz, markQuestion } from "./mark";
import { COURSE_SCOPES, courseFolder, isCourseId, type CourseScope } from "./scope";

// The life of a course (docs/base-cursos.md, point 6): one draft that learners don't see; Publish freezes it as the
// next version. Every write goes through a function of the database, which checks who writes and keeps the published
// versions as they were.

const NOT_ALLOWED = "You can't do this.";
const CHANGED = "Somebody else changed this course while you had it open. Reload the page to see it.";

const problem = (message: string) =>
  message.includes("course_changed")
    ? CHANGED
    : /42501|row-level security|not allowed/i.test(message)
      ? NOT_ALLOWED
      : `Could not save: ${message}`;

/** The course, only if the person may change it. */
async function editable(courseId: string) {
  if (!isCourseId(String(courseId))) return null;
  const me = await getCurrentUser();
  if (!me) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("courses").select("id, service_id").eq("id", courseId).maybeSingle();
  if (!data || !mayEditCourse(me, data.service_id)) return null;
  const scope: CourseScope = data.service_id === null ? "platform" : "service";
  return { supabase, scope, folder: courseFolder(data.service_id, data.id) };
}

export async function createCourse(scope: CourseScope, title: string): Promise<ActionResult & { id?: string }> {
  const me = await getCurrentUser();
  const platform = scope === "platform";
  if (!hasAuth(me, COURSE_SCOPES[platform ? "platform" : "service"].manageCode)) return fail(NOT_ALLOWED);
  const name = String(title ?? "").trim().slice(0, 120);
  if (!name) return fail("Give the course a title.");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("course_create", { p_platform: platform, p_content: newCourseContent(name) });
  if (error) return fail(problem(error.message));
  refresh();
  return { ok: "Course created.", id: String(data) };
}

export type SaveResult = { revision: number; error?: undefined } | { error: string };

export async function saveCourse(courseId: string, content: unknown, keys: unknown, revision: number): Promise<SaveResult> {
  const found = await editable(courseId);
  if (!found) return { error: NOT_ALLOWED };
  const clean = cleanCourse(content, keys, found.folder);
  if (new TextEncoder().encode(JSON.stringify(clean)).length > COURSE_MAX_BYTES) {
    return { error: "This course is too big to save. Split it into two courses." };
  }
  const { data, error } = await found.supabase.rpc("course_save_draft", {
    p_course: courseId,
    p_content: clean.content,
    p_keys: clean.keys,
    p_revision: Number(revision),
  });
  return error ? { error: problem(error.message) } : { revision: Number(data) };
}

export type PublishResult = { version: number; error?: undefined } | { error: string; problems?: Problem[] };

export async function publishCourse(courseId: string, revision: number): Promise<PublishResult> {
  const found = await editable(courseId);
  if (!found) return { error: NOT_ALLOWED };
  // What is published is what the server has, not what the browser says it has.
  const course = await readForEdit(found.scope, courseId);
  if (!course) return { error: NOT_ALLOWED };
  if (course.revision !== Number(revision)) return { error: CHANGED };
  if (!course.hasDraft) return { error: "Nothing to publish: it is the same as what is published." };
  const problems = publishProblems(course.draft);
  if (problems.length) return { error: "Some things are missing.", problems };
  const { data, error } = await found.supabase.rpc("course_publish", { p_course: courseId, p_revision: course.revision });
  if (error) return { error: problem(error.message) };
  refresh();
  return { version: Number(data) };
}

export async function discardCourseDraft(courseId: string): Promise<ActionResult> {
  const found = await editable(courseId);
  if (!found) return fail(NOT_ALLOWED);
  const { error } = await found.supabase.rpc("course_discard_draft", { p_course: courseId });
  if (error) return fail(problem(error.message));
  refresh();
  return ok("Changes thrown away.");
}

export async function setCourseArchived(courseId: string, archived: boolean): Promise<ActionResult> {
  const found = await editable(courseId);
  if (!found) return fail(NOT_ALLOWED);
  const { error } = await found.supabase
    .from("courses")
    .update({ archived_at: archived ? new Date().toISOString() : null })
    .eq("id", courseId);
  if (error) return fail(problem(error.message));
  refresh();
  return ok(archived ? "Archived. Nobody can open it now." : "Restored.");
}

export async function setCourseRenewal(courseId: string, months: number | null): Promise<ActionResult> {
  const found = await editable(courseId);
  if (!found) return fail(NOT_ALLOWED);
  const value = months === null ? null : Math.round(Number(months));
  if (value !== null && !(value >= 1 && value <= 120)) return fail("Between 1 month and 10 years.");
  const { error } = await found.supabase.from("courses").update({ renewal_months: value }).eq("id", courseId);
  if (error) return fail(problem(error.message));
  return ok("Saved.");
}

/** Only a course never published: the others are archived (people may have taken them). */
export async function deleteCourse(courseId: string): Promise<ActionResult> {
  const found = await editable(courseId);
  if (!found) return fail(NOT_ALLOWED);
  const course = await readForEdit(found.scope, courseId);
  if (!course) return fail(NOT_ALLOWED);
  if (course.published) return fail("A published course can't be deleted. Archive it.");
  const { data, error } = await found.supabase.from("courses").delete().eq("id", courseId).select("id");
  if (error || !data?.length) return fail(error ? problem(error.message) : NOT_ALLOWED);
  await removePaths(found.folder, filePaths(course.draft.content));
  refresh();
  return ok("Deleted.");
}

// ---- The preview of the editor: the learner's page, marking with the answers of the draft.

async function previewOf(courseId: string) {
  const found = await editable(courseId);
  if (!found) return null;
  const course = await readForEdit(found.scope, courseId);
  return course && { course: { id: courseId, ...course.draft.content }, keys: course.draft.keys };
}

export async function previewCheckQuestion(courseId: string, questionId: string, picked: string[]): Promise<CheckResult> {
  const found = await previewOf(courseId);
  return found ? markQuestion(found.course, found.keys, String(questionId), picked) : { error: NOT_ALLOWED };
}

export async function previewGradeQuiz(
  courseId: string,
  blockId: string,
  answers: Record<string, string[]>,
): Promise<GradeResult> {
  const found = await previewOf(courseId);
  return found ? markCourseQuiz(found.course, found.keys, String(blockId), answers) : { error: NOT_ALLOWED };
}
