import "server-only";
import { getCurrentUser, hasAuth, timeZoneOf, type CurrentUser } from "@/lib/auth/current-user";
import { AUTH } from "@/lib/auth/codes";
import { createAdminClient } from "@/lib/supabase/admin";
import { todayIn } from "@/lib/time-zones";
import { cleanCourse } from "./clean";
import type { Course, CourseKeys } from "./content";
import { cleanProgress, isFinished, NO_PROGRESS, type CourseProgress } from "./progress-data";
import { coursePercent } from "./rules";
import { asTheServiceReadsIt } from "./of-service";
import { courseFolder, isCourseId } from "./scope";
import { courseOf, myEnrolments, publishedCourses, type PublishedCourse, type Version } from "./source";
import { standingOf, type Enrolment } from "./standing";

// What is written when a person takes a course. A learner can write NOTHING of this by themselves (no permission in
// the database): the server does it with the service key, after checking here that the course and the progress are
// theirs. So a certificate can't be made up from the browser.

export type Taking = {
  me: CurrentUser;
  found: PublishedCourse;
  version: Version;
  course: Course;
  open: Enrolment | null;
  /** The last time it was completed. */
  last: Enrolment | null;
};

/** My course, in the version I am taking. null: it is not mine to take. */
export async function taking(courseId: string): Promise<Taking | null> {
  const me = await getCurrentUser();
  if (!me?.service || !hasAuth(me, AUTH.PEOPLE_COURSES) || !isCourseId(String(courseId))) return null;
  const [found] = await publishedCourses(courseId);
  if (!found) return null;
  const mine = await myEnrolments(courseId);
  if (!mine) return null;
  const { open, last } = standingOf(mine, null, "");
  const version = found.versions.find((v) => v.id === (open ?? last)?.versionId) ?? found.versions[0];
  // With the service's own last page: the course is finished when that is done too.
  const { course } = await asTheServiceReadsIt(courseOf(found, version).course, found.serviceId === null, me);
  return { me, found, version, course, open, last };
}

/** The right answers of the version being taken. Only here: the browser never gets them. */
export async function keysOf({ found, version }: Taking): Promise<CourseKeys | null> {
  const { data, error } = await createAdminClient()
    .from("course_version_keys")
    .select("keys")
    .eq("version_id", version.id)
    .maybeSingle();
  if (!data) {
    console.error("Could not read the answers of version", version.id, error?.message ?? "(no row)");
    return null;
  }
  return cleanCourse(version.content, data.keys, courseFolder(found.serviceId, found.id)).keys;
}

/** The enrolment being taken, starting it if it is the first time or it was only assigned. */
async function started(t: Taking): Promise<string> {
  const admin = createAdminClient();
  const begin = { version_id: t.version.id, title: t.course.title, started_at: new Date().toISOString() };
  if (t.open) {
    if (!t.open.startedAt) {
      const { error } = await admin.from("course_enrolments").update(begin).eq("id", t.open.id).is("started_at", null);
      if (error) throw new Error(error.message);
    }
    return t.open.id;
  }
  const { data, error } = await admin
    .from("course_enrolments")
    .insert({ ...begin, service_id: t.me.service!.id, course_id: t.found.id, user_id: t.me.id })
    .select("id")
    .single();
  if (!error) return data.id as string;
  // Started twice at once: only one open is allowed, so the other one is it.
  const again = (await myEnrolments(t.found.id))?.find((e) => e.completedOn === null);
  if (!again) throw new Error(error.message);
  return again.id;
}

/**
 * Changes the progress and closes the course when it is finished. Two writes at once don't tread on each other: each
 * one only saves over the revision it read, and tries again. Returns the id of the certificate, if finished.
 */
export async function record(t: Taking, change: (course: Course, now: CourseProgress) => CourseProgress): Promise<string | null> {
  // Already completed and not started again: reading it changes nothing.
  if (!t.open && t.last) return t.last.id;
  const admin = createAdminClient();
  const id = await started(t);

  for (let attempt = 0; attempt < 4; attempt++) {
    const { data: row, error } = await admin
      .from("course_progress")
      .select("progress, revision")
      .eq("enrolment_id", id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    const next = change(t.course, row ? cleanProgress(row.progress) : NO_PROGRESS);
    const saved = row
      ? await admin
          .from("course_progress")
          .update({ progress: next, revision: row.revision + 1, updated_at: new Date().toISOString() })
          .eq("enrolment_id", id)
          .eq("revision", row.revision)
          .select("enrolment_id")
      : await admin.from("course_progress").insert({ enrolment_id: id, progress: next }).select("enrolment_id");
    if (saved.error || !saved.data.length) continue;

    const finished = isFinished(t.course, next);
    const { error: closing } = await admin
      .from("course_enrolments")
      .update({
        percent: coursePercent(t.course, new Set(next.completed)),
        ...(finished ? { completed_on: todayIn(timeZoneOf(t.me)), title: t.course.title } : {}),
      })
      .eq("id", id)
      .is("completed_on", null);
    if (closing) throw new Error(closing.message);
    return finished ? id : null;
  }
  throw new Error("The progress kept changing while it was being saved.");
}

/** Opens a new time of a course completed before. */
export async function startAgain(t: Taking): Promise<void> {
  await started({ ...t, open: null, version: t.found.versions[0], course: courseOf(t.found).course });
}
