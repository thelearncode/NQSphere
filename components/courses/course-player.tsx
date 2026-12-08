"use client";

import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Award, Check, Lock, PanelLeft, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import type { Course, CourseApi, PolicyLinks } from "@/lib/courses/content";
import {
  NO_PROGRESS,
  useCourseProgress,
  withId,
  type CourseProgress,
  type SaveProgress,
  type UpdateProgress,
} from "@/lib/courses/progress";
import { flatLessons, lessonSteps, lockedLessons, minutesLeft, openBlocks, type FlatLesson } from "@/lib/courses/rules";
import { COURSE_THEMES, HEADING_STYLE } from "@/lib/courses/themes";
import { BlockView } from "./block-view";
import type { Learner } from "./learner";

// The learner's page of a course (docs/base-cursos.md, point 3): one lesson is one long page that moves forward as the
// learner does what it asks. A lesson completes by itself when everything required is done and its end has been seen.

type Props = {
  course: Course;
  urls: Record<string, string>;
  policies?: PolicyLinks;
  api: CourseApi;
  exitHref: string;
  /** Where the person was. */
  start?: CourseProgress;
  /** Keeps the progress. Without it nothing is kept. */
  save?: SaveProgress;
  /** Reading again a course already completed: every lesson open. */
  review?: { completed: string; certificate: string };
  /** Inside the editor: it starts at the lesson being written, every lesson is open and nothing is kept. */
  preview?: { lesson: string | null };
};

const certificateHref = (id: string) => `/people/courses/certificate/${id}`;

export function CoursePlayer({ course, urls, policies = {}, api, exitHref, start, save, review, preview }: Props) {
  const router = useRouter();
  const { progress, update, flush, ready, error, certificate } = useCourseProgress(start ?? NO_PROGRESS, save);
  const [outline, setOutline] = useState(false);
  const warned = useRef(false);
  const lessons = useMemo(() => flatLessons(course), [course]);
  const completed = useMemo(() => new Set(progress.completed), [progress.completed]);
  const done = useMemo(() => new Set(progress.done), [progress.done]);
  const open = Boolean(preview || review);
  const locked = useMemo(
    () => (open ? new Set<string>() : lockedLessons(course, completed)),
    [course, completed, open],
  );
  const lesson =
    lessons.find((l) => l.id === (progress.lesson ?? preview?.lesson) && !locked.has(l.id)) ??
    lessons.find((l) => !completed.has(l.id)) ??
    lessons[0];

  // Leaving saves first. If it can't, it says so once and lets the next click leave.
  const leave = async (href: string) => {
    if (!(await flush()) && !warned.current) {
      warned.current = true;
      return;
    }
    router.push(href);
    router.refresh();
  };

  if (!ready) return <p className="p-8 text-[13px] text-nq-ink3">Loading...</p>;
  if (!lesson) return <p className="p-8 text-sm text-nq-ink3">This course has no lessons yet.</p>;

  const steps = lessonSteps(lesson, done);
  const go = (id: string) => {
    update((now) => ({ ...now, lesson: id }));
    setOutline(false);
    window.scrollTo(0, 0);
  };

  return (
    <div className="min-h-svh bg-white text-sm text-nq-ink" style={COURSE_THEMES[course.theme].vars as React.CSSProperties}>
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-nq-line bg-white px-3 sm:px-[18px]">
        {!preview && (
          <Button variant="outline" size="sm" onClick={() => leave(exitHref)}>
            <X />
            <span className="hidden sm:inline">Exit</span>
          </Button>
        )}
        <button type="button" onClick={() => setOutline((o) => !o)} aria-label="Course outline" aria-expanded={outline} className="rounded-md border border-nq-line2 p-1.5 md:hidden">
          <PanelLeft className="size-4" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{course.title}</p>
          <p className="truncate text-xs text-nq-ink3">
            {review ? `Completed ${review.completed}. Reading it again changes nothing.` : lesson.chapter}
          </p>
        </div>
        {steps.total > 0 && (
          <div className="flex items-center gap-2.5 text-xs text-nq-ink2">
            <span className="whitespace-nowrap">
              {steps.done} of {steps.total} done
            </span>
            <span className="hidden h-2 w-36 overflow-hidden rounded-full bg-nq-line sm:block">
              <span className="block h-full bg-nq-ok transition-all duration-500" style={{ width: `${(steps.done / steps.total) * 100}%` }} />
            </span>
          </div>
        )}
        <ReadingLine />
      </header>
      {error && (
        <p role="alert" className="sticky top-14 z-30 bg-nq-badbg px-4 py-2 text-center text-[13px] text-nq-bad">
          {error}
        </p>
      )}

      <div className="md:grid md:grid-cols-[288px_minmax(0,1fr)]">
        <Outline course={course} current={lesson.id} completed={completed} locked={locked} open={outline} onGo={go} onClose={() => setOutline(false)} />
        <LessonPage
          key={lesson.id}
          lesson={lesson}
          learner={{
            courseId: course.id,
            urls,
            policies,
            progress,
            update,
            api,
            markDone: (blockId) => update((now) => ({ ...now, lesson: lesson.id, done: withId(now.done, blockId) })),
          }}
          progress={progress}
          update={update}
          next={lessons[lessons.findIndex((l) => l.id === lesson.id) + 1] ?? null}
          courseDone={lessons.every((l) => completed.has(l.id))}
          certificate={review?.certificate ?? certificate}
          onLeave={preview ? null : leave}
          exitHref={exitHref}
          onGo={go}
        />
      </div>
    </div>
  );
}

/** The thin line under the header that follows the scroll. */
function ReadingLine() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const onScroll = () => {
      const room = document.documentElement.scrollHeight - window.innerHeight;
      if (ref.current) ref.current.style.width = `${room > 0 ? Math.min(100, (window.scrollY / room) * 100) : 0}%`;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return <span ref={ref} aria-hidden="true" className="absolute -bottom-px left-0 h-[3px] bg-[var(--course-acc)]" />;
}

function Outline({
  course,
  current,
  completed,
  locked,
  open,
  onGo,
  onClose,
}: {
  course: Course;
  current: string;
  completed: Set<string>;
  locked: Set<string>;
  open: boolean;
  onGo: (id: string) => void;
  onClose: () => void;
}) {
  const left = minutesLeft(course, completed);
  const numbers = new Map(flatLessons(course).map((l) => [l.id, l.number]));
  return (
    <>
      {open && <button type="button" aria-label="Close the outline" onClick={onClose} className="fixed inset-0 top-14 z-10 bg-black/30 md:hidden" />}
      <nav
        aria-label="Course outline"
        className={cn(
          "fixed bottom-0 left-0 top-14 z-20 w-72 overflow-y-auto border-r border-nq-line bg-[#FAFAF8] px-3.5 py-4 text-[13px]",
          "md:sticky md:h-[calc(100svh-56px)] md:w-auto",
          !open && "hidden md:block",
        )}
      >
        {course.chapters.map((chapter, i) => (
          <div key={chapter.id}>
            <p className="mb-1.5 mt-4 px-2 text-[11px] uppercase tracking-wide text-nq-ink3 first:mt-0">
              {i + 1} · {chapter.title}
            </p>
            {chapter.lessons.map((l) => {
              const isDone = completed.has(l.id);
              const isLocked = locked.has(l.id);
              const isCurrent = l.id === current;
              return (
                <button
                  key={l.id}
                  type="button"
                  disabled={isLocked}
                  onClick={() => onGo(l.id)}
                  aria-current={isCurrent ? "page" : undefined}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left",
                    isCurrent ? "bg-white font-medium text-nq-ink ring-1 ring-nq-line" : "text-nq-ink2 enabled:hover:bg-nq-hover",
                    isLocked && "text-nq-ink3",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-[18px] shrink-0 items-center justify-center rounded-full border",
                      isDone ? "border-nq-ok bg-nq-ok text-white" : isCurrent ? "border-[color:var(--course-acc)] bg-[var(--course-accbg)]" : "border-nq-line2 bg-white",
                    )}
                  >
                    {isDone ? <Check className="size-3" aria-label="Completed" /> : isLocked ? <Lock className="size-2.5" aria-label="Locked" /> : null}
                  </span>
                  <span className="min-w-0 flex-1">
                    {numbers.get(l.id)} {l.title}
                  </span>
                </button>
              );
            })}
          </div>
        ))}
        <p className="mt-5 px-2 text-xs text-nq-ink3">{left > 0 ? `About ${left} min left.` : "Course completed."} Your place is saved.</p>
      </nav>
    </>
  );
}

function LessonPage({
  lesson,
  learner,
  progress,
  update,
  next,
  courseDone,
  certificate,
  onLeave,
  exitHref,
  onGo,
}: {
  lesson: FlatLesson;
  learner: Learner;
  progress: CourseProgress;
  update: UpdateProgress;
  next: FlatLesson | null;
  courseDone: boolean;
  certificate: string | null;
  /** null in the preview, which has nowhere to go back to. */
  onLeave: ((href: string) => void) | null;
  exitHref: string;
  onGo: (id: string) => void;
}) {
  const done = new Set(progress.done);
  const completed = progress.completed.includes(lesson.id);
  const { open, hidden } = openBlocks(lesson.blocks, done);
  const steps = lessonSteps(lesson, done);
  const end = useRef<HTMLDivElement>(null);

  // Completed by itself: everything required done, and the end of the page seen.
  const complete = useEffectEvent(() =>
    update((now) => ({ ...now, lesson: lesson.id, completed: withId(now.completed, lesson.id) })),
  );
  const ready = steps.allDone && !completed;
  useEffect(() => {
    const element = end.current;
    if (!ready || !element) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) complete();
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ready]);

  // Coming back to a lesson half done: to where they were.
  const resume = useEffectEvent(() => {
    const last = lesson.blocks.findLast((b) => done.has(b.id));
    if (!completed && last) document.getElementById(`block-${last.id}`)?.scrollIntoView({ block: "center" });
  });
  useEffect(() => resume(), []);

  const goTo = (blockId: string) => document.getElementById(`block-${blockId}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  const left = steps.total - steps.done;

  return (
    <main className="mx-auto w-full min-w-0 max-w-[768px] px-4 pb-36 pt-9 sm:px-6">
      <div className="relative mb-8 overflow-hidden rounded-[18px] px-6 pb-8 pt-14 text-white sm:px-9" style={{ background: "var(--course-hero)" }}>
        <p className="text-xs uppercase tracking-wide opacity-85">
          Lesson {lesson.number} · {lesson.minutes} min
        </p>
        <h1 className="mt-2 text-[28px] leading-tight sm:text-[34px]" style={HEADING_STYLE}>
          {lesson.title}
        </h1>
      </div>

      <div className="space-y-6">
        {open.map((block) => (
          <div key={block.id} id={`block-${block.id}`} className="nq-reveal scroll-mt-20 empty:hidden">
            <BlockView block={block} learner={learner} />
          </div>
        ))}
      </div>

      {hidden > 0 ? (
        <div className="relative mt-8" aria-live="polite">
          <div aria-hidden="true" className="space-y-3 opacity-50 blur-[3px]">
            {["w-2/5 h-6", "w-full h-3", "w-11/12 h-3", "w-3/4 h-3", "w-full h-40"].map((size) => (
              <div key={size} className={cn("rounded-md bg-nq-line", size)} />
            ))}
          </div>
          <p className="absolute inset-x-0 top-10 flex justify-center">
            <span className="flex items-center gap-2 rounded-full bg-nq-ink px-4 py-2 text-sm text-white">
              <Lock className="size-4" />
              Do the step above to continue
            </span>
          </p>
        </div>
      ) : (
        <div ref={end} className="mt-11 rounded-2xl border border-nq-line bg-[#FAFAF8] px-6 py-7 text-center" aria-live="polite">
          {completed ? (
            <>
              <p className="flex items-center justify-center gap-2 text-xl font-medium text-nq-ok">
                <Check className="size-5" />
                {courseDone ? "Course completed" : "Lesson complete"}
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {next && !courseDone ? (
                  <Button onClick={() => onGo(next.id)}>
                    Next: {next.number} {next.title}
                    <ArrowRight />
                  </Button>
                ) : (
                  <>
                    {courseDone && certificate && (
                      <Button asChild>
                        <Link href={certificateHref(certificate)}>
                          <Award />
                          See your certificate
                        </Link>
                      </Button>
                    )}
                    {onLeave && (
                      <Button variant="outline" onClick={() => onLeave(exitHref)}>
                        Back to courses
                      </Button>
                    )}
                  </>
                )}
              </div>
            </>
          ) : (
            <>
              <p className="text-base font-medium">
                {left > 0 ? `${left} ${left === 1 ? "step" : "steps"} left in this lesson` : "End of the lesson"}
              </p>
              {steps.next && (
                <Button variant="outline" className="mt-3" onClick={() => steps.next && goTo(steps.next.id)}>
                  Take me there
                </Button>
              )}
            </>
          )}
        </div>
      )}
    </main>
  );
}
