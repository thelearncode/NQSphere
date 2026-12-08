import "server-only";
import { ENROLMENT_COLUMNS, toEnrolment, type EnrolmentRow } from "@/lib/courses/standing";
import { createClient } from "@/lib/supabase/server";
import { courseInfos } from "@/lib/training/read";
import type { ActionCourse } from "./types";

// An action of a goal can be one of the courses the service has (docs/base-growth-plan.md, point 6): it shows how far
// the educator is, and the database marks it done when they complete the course.

/** `choices` empty also before the SQL of this has been run: the plan then works as before. */
export async function actionCourses(
  planId: string,
  educatorId: string,
  serviceId: string,
): Promise<{ byAction: Map<string, ActionCourse>; choices: { value: string; label: string }[] }> {
  const none = { byAction: new Map<string, ActionCourse>(), choices: [] };
  const supabase = await createClient();
  const linked = await supabase.from("growth_actions").select("id, course_id").eq("plan_id", planId).not("course_id", "is", null);
  if (linked.error) return none;
  const rows = linked.data as { id: string; course_id: string }[];
  const courses = await courseInfos(serviceId);
  const taken = rows.length
    ? await supabase
        .from("course_enrolments")
        .select(ENROLMENT_COLUMNS)
        .eq("user_id", educatorId)
        .in("course_id", rows.map((r) => r.course_id))
    : null;
  const enrolments = ((taken?.data ?? []) as EnrolmentRow[]).map(toEnrolment);
  const byAction = new Map(
    rows.map((r) => {
      const mine = enrolments.filter((e) => e.courseId === r.course_id);
      const open = mine.find((e) => e.completedOn === null);
      const last = mine
        .filter((e) => e.completedOn)
        .sort((a, b) => b.completedOn!.localeCompare(a.completedOn!))[0];
      const course = courses.find((c) => c.id === r.course_id);
      return [
        r.id,
        {
          id: r.course_id,
          title: course?.title ?? (open ?? last)?.title ?? "Course",
          available: Boolean(course),
          percent: open?.percent ?? (last ? 100 : 0),
          completedOn: last?.completedOn ?? null,
          certificateId: last?.id ?? null,
        },
      ];
    }),
  );
  return { byAction, choices: courses.map((c) => ({ value: c.id, label: c.title })) };
}
