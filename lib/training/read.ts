import "server-only";
import { getCurrentUser, timeZoneOf } from "@/lib/auth/current-user";
import { readDocumentsOf, readExceptions, readPeople, readTypes } from "@/lib/documents/read";
import type { DocException, DocumentType, TeamDocument } from "@/lib/documents/types";
import { coursesOfService } from "@/lib/courses/available";
import { ENROLMENT_COLUMNS, toEnrolment, type Enrolment, type EnrolmentRow } from "@/lib/courses/standing";
import { createClient } from "@/lib/supabase/server";
import { todayIn } from "@/lib/time-zones";
import { trainingLines, type CourseInfo, type TrainingLine } from "./lines";

// Reading what Training needs (docs/base-training.md). Everything with the person's session: RLS decides.

/** The published courses a service has (its own and the NQSphere ones), not archived. */
export async function courseInfos(serviceId: string): Promise<CourseInfo[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("courses")
    .select("id, renewal_months, course_versions(number, published_at, title:content->>title)")
    .or(await coursesOfService(serviceId))
    .is("archived_at", null);
  if (error) {
    console.error("Could not read the courses:", error.message);
    return [];
  }
  type Row = {
    id: string;
    renewal_months: number | null;
    course_versions: { number: number; published_at: string | null; title: string }[];
  };
  return ((data ?? []) as unknown as Row[])
    .flatMap((c) => {
      const last = c.course_versions.filter((v) => v.published_at).sort((a, b) => b.number - a.number)[0];
      return last ? [{ id: c.id, title: last.title, renewalMonths: c.renewal_months }] : [];
    })
    .sort((a, b) => a.title.localeCompare(b.title));
}

export type TrainingData = {
  types: DocumentType[];
  uploads: TeamDocument[];
  exceptions: DocException[];
  enrolments: Enrolment[];
  courses: CourseInfo[];
};

export async function readTraining(serviceId: string, personIds: string[]): Promise<TrainingData> {
  const supabase = await createClient();
  const [types, uploads, exceptions, courses, taken] = await Promise.all([
    readTypes(serviceId, true, "training"),
    readDocumentsOf(personIds, "training"),
    readExceptions(personIds),
    courseInfos(serviceId),
    personIds.length
      ? supabase.from("course_enrolments").select(ENROLMENT_COLUMNS).in("user_id", personIds)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (taken.error) console.error("Could not read the progress:", taken.error.message);
  return { types, uploads, exceptions, courses, enrolments: ((taken.data ?? []) as EnrolmentRow[]).map(toEnrolment) };
}

/** The lines of one person out of what was read for several. */
export const linesOf = (data: TrainingData, person: { id: string; roles: string[] }, today: string): TrainingLine[] =>
  trainingLines({
    types: data.types,
    uploads: data.uploads.filter((d) => d.personId === person.id),
    exceptions: data.exceptions.filter((e) => e.personId === person.id),
    enrolments: data.enrolments.filter((e) => e.userId === person.id),
    courses: data.courses,
    roles: person.roles,
    today,
  });

/**
 * The training of ONE person, as My Training, Courses and To do see it. With the session of who looks (RLS): her own, or
 * her coordinator's view of her (Follow-up, Irene 21/12/2026).
 */
export async function trainingOf(serviceId: string, personId: string, name: string, today: string) {
  const [people, data] = await Promise.all([readPeople(serviceId, [personId]), readTraining(serviceId, [personId])]);
  const person = people[0] ?? { id: personId, name, roles: [], roleNames: [], relief: false };
  return { person, data, lines: linesOf(data, person, today) };
}

/** My own training, as My Training, Courses and To do see it. */
export async function myTraining() {
  const me = await getCurrentUser();
  if (!me?.service) return null;
  return trainingOf(me.service.id, me.id, me.profile?.fullName ?? "", todayIn(timeZoneOf(me)));
}
