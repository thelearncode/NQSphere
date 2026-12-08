import Link from "next/link";
import { BookOpen, CircleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Pill } from "@/components/app-shell/page-parts";
import { RetakeButton } from "@/components/courses/retake-button";
import { flatLessons } from "@/lib/courses/rules";
import type { LearnerCourse } from "@/lib/courses/source";
import { STATUS } from "@/lib/courses/standing";
import { COURSE_THEMES } from "@/lib/courses/themes";

// The courses of a person, as cards (docs/mockups/nqsphere-courses.html, "My courses").

export type CardData = LearnerCourse & {
  /** The dates, already written the way the person likes them. */
  due: string | null;
  completed: string | null;
  until: string | null;
  outsideUntil: string | null;
};

function CourseCard({ course, urls, fromNqsphere, standing, compulsory, outside, due, completed, until, outsideUntil }: CardData) {
  const lessons = flatLessons(course);
  const minutes = lessons.reduce((sum, l) => sum + l.minutes, 0);
  const cover = course.cover ? urls[course.cover.path] : undefined;
  const { status, open, last } = standing;
  const percent = open ? open.percent : last || outside ? 100 : 0;
  const href = `/people/courses/${course.id}`;

  return (
    <article className="flex flex-col overflow-hidden rounded-[14px] border border-nq-line bg-white" style={COURSE_THEMES[course.theme].vars as React.CSSProperties}>
      <div className="relative flex aspect-video items-center justify-center text-white" style={{ background: "var(--course-hero)" }}>
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element -- a signed link of the private bucket, not a static image
          <img src={cover} alt="" className="absolute inset-0 size-full object-cover" />
        ) : (
          <BookOpen className="size-12" strokeWidth={1.25} />
        )}
        {fromNqsphere && (
          // One list for all of them; the label says which ones are NQSphere's (Irene, 08/12/2026).
          <span className="absolute left-2.5 top-2.5 rounded-full bg-white px-2 py-0.5 text-xs font-medium text-nq-acc shadow-sm">
            From NQSphere
          </span>
        )}
        {compulsory && (
          <span className="absolute right-2.5 top-2.5 flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-xs font-medium text-nq-warn shadow-sm">
            <CircleAlert className="size-3.5" />
            Compulsory
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 px-4 py-3.5">
        <h2 className="text-[15px] font-medium">{course.title}</h2>
        {course.summary && <p className="text-[13px] text-nq-ink2">{course.summary}</p>}
        <div className="flex flex-wrap gap-1.5">
          {status && <Pill tone={STATUS[status].tone}>{STATUS[status].label}</Pill>}
          {course.areas.map((a) => (
            <Pill key={a}>{a}</Pill>
          ))}
          <Pill>{minutes} min</Pill>
          <Pill>{lessons.length === 1 ? "1 lesson" : `${lessons.length} lessons`}</Pill>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-nq-line">
          <div className={percent === 100 ? "h-full bg-nq-ok" : "h-full bg-nq-acc"} style={{ width: `${percent}%` }} />
        </div>
        <p className={cn("text-[13px] text-nq-ink3", status === "overdue" && "text-nq-bad")}>
          {open
            ? [open.startedAt ? `${percent}%` : null, due ? `Due ${due}` : null].filter(Boolean).join(" · ") || "Not started"
            : outside
              ? `Done outside${outsideUntil ? ` · valid until ${outsideUntil}` : ""}`
              : last
              ? `Completed ${completed}${until ? ` · valid until ${until}` : ""}`
              : "Not started"}
        </p>
        <div className="mt-auto flex flex-wrap gap-2 pt-1">
          {standing.mayRenew && <RetakeButton courseId={course.id} />}
          <Button asChild size="sm" variant={standing.mayRenew || (!open && (last || outside)) ? "outline" : "default"}>
            <Link href={href}>{open?.startedAt ? "Continue" : !open && last ? "Review" : "Start"}</Link>
          </Button>
          {last && (
            <Button asChild size="sm" variant="outline">
              <Link href={`/people/courses/certificate/${last.id}`}>Certificate</Link>
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}

export function CourseCards({ courses }: { courses: CardData[] }) {
  return (
    <div className="grid max-w-[1088px] grid-cols-[repeat(auto-fill,minmax(270px,1fr))] gap-[18px]">
      {courses.map((c) => (
        <CourseCard key={c.course.id} {...c} />
      ))}
    </div>
  );
}
