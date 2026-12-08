"use server";

import { refresh } from "next/cache";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { AUTH } from "@/lib/auth/codes";
import { getCurrentUser, hasAuth } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { emailAssignment } from "./assign-email";
import { UUID } from "@/lib/team/types";

// Giving courses to people. The database checks again who may give what to whom (course_assign, course_unassign).

const NOT_ALLOWED = "You can't do this.";

async function mayAssign() {
  return hasAuth(await getCurrentUser(), AUTH.PEOPLE_COURSES_ASSIGN);
}

export async function assignCourse(courseId: string, userIds: string[], dueOn: string): Promise<ActionResult> {
  if (!(await mayAssign()) || !UUID.test(String(courseId))) return fail(NOT_ALLOWED);
  const users = Array.isArray(userIds) ? userIds.filter((id) => UUID.test(id)).slice(0, 500) : [];
  if (!users.length) return fail("Choose at least one person.");
  const due = /^\d{4}-\d{2}-\d{2}$/.test(String(dueOn)) ? dueOn : null;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("course_assign", { p_course: courseId, p_users: users, p_due: due });
  if (error) return fail(`Could not assign the course: ${error.message}`);
  const assigned = data === 1 ? "Assigned to 1 person." : `Assigned to ${data} people.`;
  // The course stays assigned whatever happens to the email: the message says if some did not go.
  let email = "";
  try {
    const me = await getCurrentUser();
    const { sent, failed } = me ? await emailAssignment(me, courseId, users) : { sent: 0, failed: 0 };
    if (failed) email = ` ${failed} of ${sent + failed} emails could not be sent.`;
    else if (sent) email = sent === 1 ? " Email sent." : " Emails sent.";
  } catch (failure) {
    console.error("Could not send the emails of an assignment:", failure);
    email = " The emails could not be sent.";
  }
  refresh();
  return ok(`${assigned}${email}`);
}

export async function unassignCourse(enrolmentId: string): Promise<ActionResult> {
  if (!(await mayAssign()) || !UUID.test(String(enrolmentId))) return fail(NOT_ALLOWED);
  const supabase = await createClient();
  const { error } = await supabase.rpc("course_unassign", { p_enrolment: enrolmentId });
  if (error) return fail(`Could not remove it: ${error.message}`);
  refresh();
  return ok("Assignment removed.");
}
