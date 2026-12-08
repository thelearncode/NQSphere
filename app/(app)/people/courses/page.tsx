import { Suspense } from "react";
import Link from "next/link";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth, requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import { PageLoading, PageTitle, Panel } from "@/components/app-shell/page-parts";
import { CertificateList } from "@/components/courses/certificate-list";
import { CourseCards } from "@/components/courses/course-cards";
import { StoreButton } from "@/components/courses/store/store-button";
import { Button } from "@/components/ui/button";
import { COURSE_SCOPES } from "@/lib/courses/scope";
import { listCourses } from "@/lib/courses/source";
import { countToDiscover } from "@/lib/courses/store-read";

// People -> Courses (docs/base-cursos.md, "Motor de cursos nuevo"): the published courses of the service, where the
// person stands with each one, and their certificates.
async function MyCourses() {
  const me = await requireAuth(AUTH.PEOPLE_COURSES);
  const buy = hasAuth(me, AUTH.PEOPLE_COURSES_BUY);
  const [{ courses, certificates, saving }, toDiscover] = await Promise.all([listCourses(), buy ? countToDiscover() : 0]);
  const write = (day: string | null | undefined) =>
    day ? formatDate(day, me.profile?.dateFormat ?? "dd/mm/yyyy", timeZoneOf(me)) : null;
  const manage = hasAuth(me, COURSE_SCOPES.service.manageCode);
  return (
    <>
      <PageTitle
        title="Courses"
        subtitle="Learn at your own pace. Your place is saved."
        beside={
          (manage || buy) && (
            <span className="inline-flex gap-2">
              {buy && <StoreButton toDiscover={toDiscover} />}
              {manage && (
                <Button asChild variant="outline" size="sm">
                  <Link href={COURSE_SCOPES.service.manageHref}>Manage courses</Link>
                </Button>
              )}
            </span>
          )
        }
      />
      {!saving && (
        <p className="mb-3 text-[13px] text-nq-warn">Progress is not being saved yet: run the SQL of the progress in Supabase.</p>
      )}
      {courses.length ? (
        // One list, what has to be done first: the card itself says which ones are compulsory (Irene, 08/12/2026).
        <CourseCards
          courses={[...courses]
            .sort((x, y) => Number(y.pending) - Number(x.pending) || Number(y.compulsory) - Number(x.compulsory))
            .map((c) => ({
              ...c,
              due: write(c.standing.open?.dueOn),
              completed: write(c.standing.last?.completedOn),
              until: write(c.standing.validUntil),
              outsideUntil: write(c.outside?.until),
            }))}
        />
      ) : (
        <Panel className="max-w-xl">
          <p className="text-sm text-nq-ink2">There are no courses yet.</p>
        </Panel>
      )}
      {certificates.length > 0 && (
        <section className="mt-8 max-w-[1088px]">
          <h2 className="mb-2 text-base font-medium">My certificates</h2>
          <CertificateList
            certificates={certificates.map((c) => ({ ...c, completed: write(c.completedOn)!, until: write(c.validUntil) }))}
          />
        </section>
      )}
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <MyCourses />
    </Suspense>
  );
}
