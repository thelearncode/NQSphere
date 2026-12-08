import "server-only";
import type { CurrentUser } from "@/lib/auth/current-user";
import { timeZoneOf } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import { notifyPeople } from "@/lib/email/notify";
import { createAdminClient } from "@/lib/supabase/admin";

// The email that goes with an assignment made by hand (Irene, 08/12/2026: "Sí, con email").

/**
 * To the people of `userIds` whom I have just assigned the course (read back from the database, so an email never goes
 * to somebody the database refused). Returns how many went and how many could not.
 */
export async function emailAssignment(me: CurrentUser, courseId: string, userIds: string[]) {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("course_enrolments")
    .select("title, due_on, person:app_users!course_enrolments_user_id_fkey(email, full_name, status)")
    .eq("course_id", courseId)
    .eq("assigned_by", me.id)
    .is("completed_on", null)
    .in("user_id", userIds);
  if (error) throw new Error(error.message);
  type Row = { title: string; due_on: string | null; person: { email: string; full_name: string; status: string } | null };
  const rows = (data as unknown as Row[]).filter((r) => r.person?.email && r.person.status !== "archived");
  if (!rows.length) return { sent: 0, failed: 0 };

  const { title, due_on } = rows[0];
  const by = me.profile?.fullName ?? "Your service";
  const due = due_on ? ` Please complete it by ${formatDate(due_on, "d mmm yyyy", timeZoneOf(me))}.` : "";
  return notifyPeople(
    rows.map((r) => ({ email: r.person!.email, name: r.person!.full_name })),
    {
      subject: "You have a course to do",
      line: `${by} assigned you the course "${title}".${due}`,
      path: `/people/courses/${courseId}`,
      button: "Open the course",
    },
  );
}
