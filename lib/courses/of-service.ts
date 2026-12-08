import "server-only";
import type { CurrentUser } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import type { Course, PolicyLinks } from "./content";
import { cleanOwnLesson, withOwnLesson } from "./own-lesson";
import { policyLinks } from "./policy-links";
import { topicsOf, withPolicies } from "./topics";

// A NQSphere course as one service reads it: its own policies where the course names a topic, and its own last page.

/** Which policy the service chose for each topic. Empty before its SQL has been run. */
export async function chosenPolicies(serviceId: string): Promise<Record<string, string>> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("services").select("policy_topics").eq("id", serviceId).maybeSingle();
  const value = error ? null : (data?.policy_topics as unknown);
  return value && typeof value === "object" ? (value as Record<string, string>) : {};
}

export async function ownLessonOf(courseId: string, serviceId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("course_service_lessons")
    .select("lesson")
    .eq("course_id", courseId)
    .eq("service_id", serviceId)
    .maybeSingle();
  return error || !data ? null : cleanOwnLesson(data.lesson);
}

/** `platform`: it is a NQSphere course. A service's own course stays as it is. */
export async function asTheServiceReadsIt(
  course: Course,
  platform: boolean,
  me: CurrentUser,
): Promise<{ course: Course; policies: PolicyLinks }> {
  const policies = (await policyLinks()) ?? {};
  if (!platform || !me.service) return { course, policies };
  const whole = withOwnLesson(course, await ownLessonOf(course.id, me.service.id), me.service.name);
  const chosen = topicsOf(whole).length ? await chosenPolicies(me.service.id) : {};
  return { course: withPolicies(whole, chosen, policies), policies };
}
