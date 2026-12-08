import "server-only";
import { getCurrentUser, timeZoneOf } from "@/lib/auth/current-user";
import { signPaths } from "@/lib/files/sign";
import { createClient } from "@/lib/supabase/server";
import { todayIn } from "@/lib/time-zones";
import { readTypes } from "@/lib/documents/read";
import { periodMonths } from "@/lib/training/lines";
import { myTraining } from "@/lib/training/read";
import { coursesOfService } from "./available";
import { cleanCourse, filePaths } from "./clean";
import type { Course, PolicyLinks } from "./content";
import { asTheServiceReadsIt } from "./of-service";
import { cleanProgress, NO_PROGRESS, type CourseProgress } from "./progress-data";
import { courseFolder, isCourseId } from "./scope";
import {
  ENROLMENT_COLUMNS,
  NO_RULES,
  standingOf,
  toEnrolment,
  validUntil,
  type CourseRules,
  type Enrolment,
  type EnrolmentRow,
  type Standing,
} from "./standing";

// What a LEARNER reads: the published courses their service has (its own and the NQSphere ones) and their own progress (docs/base-cursos.md). The
// editor reads drafts elsewhere (lib/courses/manage-read.ts); the writes are in lib/courses/learn.ts.

export type Version = { id: string; number: number; content: unknown; published_at: string | null };
/** serviceId null: a NQSphere course. */
export type PublishedCourse = { id: string; serviceId: string | null; versions: Version[] };

/** The courses my service has that are published and not archived (RLS only gives me those). Newest version first. */
export async function publishedCourses(id?: string): Promise<PublishedCourse[]> {
  const me = await getCurrentUser();
  if (!me?.service) return [];
  const supabase = await createClient();
  let query = supabase
    .from("courses")
    .select("id, service_id, course_versions(id, number, content, published_at)")
    .or(await coursesOfService(me.service.id))
    .is("archived_at", null);
  if (id) query = query.eq("id", id);
  const { data, error } = await query;
  if (error) {
    console.error("Could not read the courses:", error.message);
    return [];
  }
  return ((data ?? []) as { id: string; service_id: string | null; course_versions: Version[] }[]).flatMap((row) => {
    const versions = row.course_versions.filter((v) => v.published_at !== null).sort((a, b) => b.number - a.number);
    return versions.length ? [{ id: row.id, serviceId: row.service_id, versions }] : [];
  });
}

/** The course as a version has it. */
export function courseOf(found: PublishedCourse, version: Version = found.versions[0]): { course: Course; folder: string } {
  const folder = courseFolder(found.serviceId, found.id);
  const { content } = cleanCourse(version.content, {}, folder);
  return { course: { id: found.id, ...content }, folder };
}

/** Renewal of each course: what Training asks for it; otherwise its own. */
export async function courseRules(courseIds: string[]): Promise<Map<string, CourseRules>> {
  if (!courseIds.length) return new Map();
  const me = await getCurrentUser();
  const supabase = await createClient();
  const [{ data }, types] = await Promise.all([
    supabase.from("courses").select("id, renewal_months").in("id", courseIds),
    me?.service ? readTypes(me.service.id, false, "training") : Promise.resolve([]),
  ]);
  return new Map(
    ((data ?? []) as { id: string; renewal_months: number | null }[]).map((c) => {
      const asked = types.find((t) => t.courseId === c.id);
      return [
        c.id,
        asked
          ? { renewalMonths: periodMonths(asked), daysBefore: asked.askDaysBefore }
          : { renewalMonths: c.renewal_months, daysBefore: NO_RULES.daysBefore },
      ];
    }),
  );
}

/** Every time I took a course. null: the table is not there yet (the SQL has not been run). */
export async function myEnrolments(courseId?: string): Promise<Enrolment[] | null> {
  const me = await getCurrentUser();
  if (!me) return [];
  const supabase = await createClient();
  let query = supabase.from("course_enrolments").select(ENROLMENT_COLUMNS).eq("user_id", me.id);
  if (courseId) query = query.eq("course_id", courseId);
  const { data, error } = await query;
  if (error) {
    console.error("Could not read the progress:", error.message);
    return null;
  }
  return (data as EnrolmentRow[]).map(toEnrolment);
}

export type MyCourse = {
  standing: Standing;
  compulsory: boolean;
  pending: boolean;
  /** Met with a certificate from outside, so our course is not asked now. */
  outside: { until: string | null } | null;
};
/** fromNqsphere: made by NQSphere and bought (or added) by the service; the card says so. */
export type LearnerCourse = MyCourse & { course: Course; urls: Record<string, string>; fromNqsphere: boolean };
export type Certificate = { id: string; title: string; completedOn: string; validUntil: string | null };

/** Where I stand with each of these courses, and whether I have to do it (the lines of My Training say it). */
async function myStates(courseIds: string[]) {
  const me = await getCurrentUser();
  const [mine, training] = await Promise.all([myEnrolments(), myTraining()]);
  const rules = await courseRules([...new Set([...courseIds, ...(mine ?? []).map((e) => e.courseId)])]);
  const today = todayIn(timeZoneOf(me));
  const stateOf = (courseId: string): MyCourse => {
    const rule = rules.get(courseId) ?? NO_RULES;
    const rows = (mine ?? []).filter((e) => e.courseId === courseId);
    const standing = standingOf(rows, rule.renewalMonths, today, rule.daysBefore);
    const line = training?.lines.find((l) => l.courseId === courseId);
    const compulsory = Boolean(line && line.type !== "Optional");
    const outside = line?.how === "certificate" && !line.pending ? { until: line.validUntil } : null;
    return { standing, compulsory, pending: compulsory && Boolean(line?.pending), outside };
  };
  return { mine, rules, stateOf };
}

export async function listCourses(): Promise<{ courses: LearnerCourse[]; certificates: Certificate[]; saving: boolean }> {
  const me = await getCurrentUser();
  if (!me) return { courses: [], certificates: [], saving: true };
  const found = await publishedCourses();
  const { mine, rules, stateOf } = await myStates(found.map((f) => f.id));

  const courses = await Promise.all(
    found.map(async (f) => {
      const { course, folder } = courseOf(f);
      return {
        course,
        urls: await signPaths(folder, course.cover ? [course.cover.path] : []),
        fromNqsphere: f.serviceId === null,
        ...stateOf(f.id),
      };
    }),
  );

  // Every completion, also of courses archived since: a certificate is never lost.
  const certificates = (mine ?? [])
    .filter((e) => e.completedOn)
    .map((e) => ({
      id: e.id,
      title: e.title,
      completedOn: e.completedOn!,
      validUntil: validUntil(e.completedOn!, rules.get(e.courseId)?.renewalMonths ?? null),
    }))
    .sort((a, b) => b.completedOn.localeCompare(a.completedOn));

  return {
    courses: courses.sort((a, b) => a.course.title.localeCompare(b.course.title)),
    certificates,
    saving: mine !== null,
  };
}

export type Session = {
  course: Course;
  urls: Record<string, string>;
  policies: PolicyLinks;
  progress: CourseProgress;
  /** false before the SQL of the progress has been run. */
  saving: boolean;
  /** Set when reading again a course already completed: nothing changes. */
  review: Enrolment | null;
  /** Which time they are taking it: the screen starts afresh with a new one. */
  attempt: number;
};

/** A course opened by me: the version I started, where I was. Only reads. */
export async function openSession(courseId: string): Promise<Session | null> {
  if (!isCourseId(courseId)) return null;
  const me = await getCurrentUser();
  const [found] = await publishedCourses(courseId);
  if (!me || !found) return null;
  const mine = await myEnrolments(courseId);
  const { open, last } = standingOf(mine ?? [], null, "");
  const now = open ?? last;
  const version = found.versions.find((v) => v.id === now?.versionId) ?? found.versions[0];
  const { course: written, folder } = courseOf(found, version);
  const { course, policies } = await asTheServiceReadsIt(written, found.serviceId === null, me);

  let progress = NO_PROGRESS;
  if (now) {
    const supabase = await createClient();
    const { data } = await supabase.from("course_progress").select("progress").eq("enrolment_id", now.id).maybeSingle();
    if (data) progress = cleanProgress(data.progress);
  }

  return {
    course,
    urls: await signPaths(folder, filePaths(course)),
    policies,
    progress,
    saving: mine !== null,
    review: open ? null : last,
    attempt: (mine ?? []).filter((e) => e.completedOn).length,
  };
}
