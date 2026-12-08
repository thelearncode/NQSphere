import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import { BackLink, PageLoading, PageTitle, Panel } from "@/components/app-shell/page-parts";
import {
  discardCourseDraft,
  previewCheckQuestion,
  previewGradeQuiz,
  publishCourse,
  saveCourse,
  setCourseRenewal,
} from "@/lib/courses/manage-actions";
import { listForManage, readForEdit } from "@/lib/courses/manage-read";
import { COURSE_SCOPES, type CourseScope } from "@/lib/courses/scope";
import { readSelling } from "@/lib/courses/store-read";
import { givenCourses } from "@/lib/courses/own-lesson-read";
import { policyLinks } from "@/lib/courses/policy-links";
import { OwnLessons } from "./own-lessons";
import { CourseEditor } from "../editor/course-editor";
import { CoursePlayer } from "../course-player";
import { CourseList } from "./course-list";

// The three pages of making courses, written once for a service and for NQSphere (docs/base-cursos.md, point 9).

// ---- The list

async function ManageList({ scope }: { scope: CourseScope }) {
  const me = await requireAuth(COURSE_SCOPES[scope].manageCode);
  const [courses, selling] = await Promise.all([listForManage(scope), scope === "platform" ? readSelling() : null]);
  const given = scope === "service" && me.service ? await givenCourses(me.service.id) : [];
  const policies = given.length ? await policyLinks() : null;
  const format = me.profile?.dateFormat ?? "dd/mm/yyyy";
  const zone = timeZoneOf(me);
  return (
    <>
      {scope === "service" && <BackLink href="/people/courses" label="Courses" />}
      <PageTitle
        title={scope === "service" ? "Manage courses" : "Courses"}
        subtitle={
          scope === "service"
            ? "Make your service's courses. Learners only see what you publish."
            : "The NQSphere courses. A service has one when you give it, or when it takes it from the course store."
        }
      />
      {courses === null ? (
        <Panel className="max-w-xl">
          <p className="font-medium">The course tables are not there yet.</p>
          <p className="mt-1 text-[13px] text-nq-ink3">Run the SQL of the courses in Supabase and reload this page.</p>
        </Panel>
      ) : (
        <CourseList
          selling={selling}
          scope={scope}
          courses={courses.map((c) => ({
            ...c,
            day: formatDate(c.updatedAt, "yyyy-mm-dd", zone),
            dayText: formatDate(c.updatedAt, format, zone),
          }))}
        />
      )}
      {given.length > 0 && <OwnLessons courses={given} policies={policies} />}
    </>
  );
}

export function ManageCoursesPage({ scope }: { scope: CourseScope }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <ManageList scope={scope} />
    </Suspense>
  );
}

// ---- The editor and its preview: full screen, in the (player) group.

type Params = Promise<{ courseId: string }>;

const loading = (
  <div className="p-8">
    <PageLoading />
  </div>
);

async function Editor({ scope, params }: { scope: CourseScope; params: Params }) {
  const { courseId } = await params;
  await requireAuth(COURSE_SCOPES[scope].manageCode);
  const course = await readForEdit(scope, courseId);
  if (!course) notFound();
  return (
    <CourseEditor
      key={course.courseId}
      scope={scope}
      course={course}
      api={{ save: saveCourse, publish: publishCourse, discard: discardCourseDraft, renew: setCourseRenewal }}
    />
  );
}

export function EditorPage({ scope, params }: { scope: CourseScope; params: Params }) {
  return (
    <Suspense fallback={loading}>
      <Editor scope={scope} params={params} />
    </Suspense>
  );
}

type Search = Promise<{ lesson?: string | string[] }>;

async function Preview({ scope, params, searchParams }: { scope: CourseScope; params: Params; searchParams: Search }) {
  const [{ courseId }, search] = await Promise.all([params, searchParams]);
  await requireAuth(COURSE_SCOPES[scope].manageCode);
  const course = await readForEdit(scope, courseId);
  if (!course) notFound();
  return (
    <CoursePlayer
      key={`${course.courseId}-${course.revision}`}
      course={{ id: course.courseId, ...course.draft.content }}
      urls={course.urls}
      policies={course.policies ?? {}}
      api={{ checkQuestion: previewCheckQuestion, gradeQuiz: previewGradeQuiz }}
      exitHref={COURSE_SCOPES[scope].manageHref}
      preview={{ lesson: typeof search.lesson === "string" ? search.lesson : null }}
    />
  );
}

export function PreviewPage(props: { scope: CourseScope; params: Params; searchParams: Search }) {
  return (
    <Suspense fallback={loading}>
      <Preview {...props} />
    </Suspense>
  );
}
