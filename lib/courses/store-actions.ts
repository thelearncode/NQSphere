"use server";

import { refresh } from "next/cache";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { AUTH } from "@/lib/auth/codes";
import { getCurrentUser, hasAuth } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { isCourseId } from "./scope";

// The course store (docs/base-cursos.md, "La tienda"). The database checks who does what in every one of these.

const NOT_ALLOWED = "You can't do this.";

/** NQSphere: the price of a course, and whether every service finds it in its store. */
export async function setCourseSale(courseId: string, inStore: boolean, price: number): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!hasAuth(me, AUTH.PLATFORM_COURSES_MANAGE) || !isCourseId(String(courseId))) return fail(NOT_ALLOWED);
  const value = Math.round(Number(price) * 100) / 100;
  if (!Number.isFinite(value) || value < 0 || value > 100000) return fail("Write a price of 0 or more.");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("courses")
    .update({ in_store: Boolean(inStore), price: value })
    .eq("id", courseId)
    .is("service_id", null)
    .select("id");
  if (error) return fail(`Could not save: ${error.message}`);
  if (!data.length) return fail("Course not found.");
  refresh();
  return ok(inStore ? "Saved. Every service sees it in its course store." : "Saved. Only the services you offer it to see it.");
}

const DONE = {
  offer: "Offered. Its admin sees it in the course store.",
  withdraw: "Taken out of its store.",
  remove: "Removed from the service.",
};

/** NQSphere: puts a course in the store of one service, takes it out, or takes away one that was free. */
export async function decideCourse(courseId: string, serviceId: string, what: "offer" | "withdraw" | "remove"): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!hasAuth(me, AUTH.PLATFORM_COURSES_MANAGE)) return fail(NOT_ALLOWED);
  if (!isCourseId(String(courseId)) || !isCourseId(String(serviceId)) || !Object.hasOwn(DONE, what)) return fail(NOT_ALLOWED);
  const supabase = await createClient();
  const { error } = await supabase.rpc("course_decide", { p_course: courseId, p_service: serviceId, p_action: what });
  if (error) return fail(`Could not save: ${error.message}`);
  refresh();
  return ok(DONE[what]);
}

/**
 * The admin of a service buys a course (or adds a free one): the team has it at once and it goes to what NQSphere
 * has to invoice (Irene, 08/12/2026 and 23/12/2026). `total`: what they were shown, GST included; the database refuses if it is not that any more.
 */
export async function buyCourse(courseId: string, total: number): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!me?.service || !hasAuth(me, AUTH.PEOPLE_COURSES_BUY) || !isCourseId(String(courseId))) return fail(NOT_ALLOWED);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("course_buy", { p_course: courseId, p_total: Number(total) });
  if (error) return fail(error.message);
  refresh();
  return ok(data ? "Bought. Your team has it in Courses." : "Added. Your team has it in Courses.");
}
