import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import { PageLoading } from "@/components/app-shell/page-parts";
import { CoursePlayer } from "@/components/courses/course-player";
import { checkQuestion, gradeQuiz, saveProgress } from "@/lib/courses/actions";
import { openSession } from "@/lib/courses/source";

// A course, full screen: the (player) group has no sidebar, only the course (docs/base-cursos.md, point 3).
async function Player({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  const me = await requireAuth(AUTH.PEOPLE_COURSES);
  const session = await openSession(courseId);
  if (!session) notFound();
  const { review } = session;
  return (
    <CoursePlayer
      key={`${session.course.id}-${session.attempt}-${review ? "review" : "open"}`}
      course={session.course}
      urls={session.urls}
      policies={session.policies}
      api={{ checkQuestion, gradeQuiz }}
      exitHref="/people/courses"
      start={session.progress}
      save={session.saving && !review ? saveProgress.bind(null, courseId) : undefined}
      review={
        review?.completedOn
          ? {
              completed: formatDate(review.completedOn, me.profile?.dateFormat ?? "dd/mm/yyyy", timeZoneOf(me)),
              certificate: review.id,
            }
          : undefined
      }
    />
  );
}

export default function Page({ params }: { params: Promise<{ courseId: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="p-8">
          <PageLoading />
        </div>
      }
    >
      <Player params={params} />
    </Suspense>
  );
}
