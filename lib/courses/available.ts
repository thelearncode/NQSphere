import "server-only";
import { createClient } from "@/lib/supabase/server";

// Which courses a service has (docs/base-cursos.md, "La tienda"): its own, and the NQSphere ones it was given.
// RLS says the same; this is only so the queries ask for them.

/** The NQSphere courses given to a service. Empty before the SQL of the store has been run. */
async function givenCourseIds(serviceId: string): Promise<string[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("course_access")
    .select("course_id")
    .eq("service_id", serviceId)
    .eq("status", "active");
  return error ? [] : (data as { course_id: string }[]).map((row) => row.course_id);
}

/** For `.or(...)` on the courses table: the ones this service has today. */
export async function coursesOfService(serviceId: string): Promise<string> {
  const given = await givenCourseIds(serviceId);
  const own = `service_id.eq.${serviceId}`;
  return given.length ? `${own},and(service_id.is.null,id.in.(${given.join(",")}))` : own;
}
