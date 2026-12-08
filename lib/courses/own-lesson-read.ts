import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Lesson } from "./content";
import { cleanOwnLesson } from "./own-lesson";

export type GivenCourse = { id: string; title: string; lesson: Lesson | null };

/** The NQSphere courses a service has, each with the page it added. Empty before the SQL of the store. */
export async function givenCourses(serviceId: string): Promise<GivenCourse[]> {
  const supabase = await createClient();
  const access = await supabase.from("course_access").select("course_id").eq("service_id", serviceId).eq("status", "active");
  const ids = ((access.data ?? []) as { course_id: string }[]).map((a) => a.course_id);
  if (!ids.length) return [];
  const [courses, lessons] = await Promise.all([
    supabase
      .from("courses")
      .select("id, course_versions(number, published_at, title:content->>title)")
      .in("id", ids)
      .is("archived_at", null),
    supabase.from("course_service_lessons").select("course_id, lesson").eq("service_id", serviceId),
  ]);
  if (courses.error) {
    console.error("Could not read the courses:", courses.error.message);
    return [];
  }
  type Row = { id: string; course_versions: { number: number; published_at: string | null; title: string }[] };
  const own = new Map(((lessons.data ?? []) as { course_id: string; lesson: unknown }[]).map((l) => [l.course_id, l.lesson]));
  return ((courses.data ?? []) as unknown as Row[])
    .flatMap((c) => {
      const last = c.course_versions.filter((v) => v.published_at).sort((a, b) => b.number - a.number)[0];
      if (!last) return [];
      return [{ id: c.id, title: last.title, lesson: own.has(c.id) ? cleanOwnLesson(own.get(c.id)) : null }];
    })
    .sort((a, b) => a.title.localeCompare(b.title));
}
