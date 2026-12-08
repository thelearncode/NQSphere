"use client";

import { useEffect, useEffectEvent, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowLeft, Check, CloudUpload, Monitor, Redo2, Rocket, Settings, Smartphone, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/app-shell/modal";
import { FormError, Notice } from "@/components/app-shell/form-parts";
import { Segmented } from "@/components/app-shell/segmented";
import { publishProblems, type Problem } from "@/lib/courses/clean";
import { flatLessons } from "@/lib/courses/rules";
import { COURSE_SCOPES, type CourseScope } from "@/lib/courses/scope";
import { COURSE_THEMES } from "@/lib/courses/themes";
import type { CourseDraft } from "@/lib/courses/kinds";
import type { PublishResult, SaveResult } from "@/lib/courses/manage-actions";
import type { EditableCourse } from "@/lib/courses/manage-read";
import type { ActionResult } from "@/lib/action-result";
import { uploadToFolder } from "@/lib/files/upload";
import { IconButton } from "./block-fields";
import { Canvas } from "./canvas";
import { FilesContext, type EditorFiles } from "./files";
import { Outline } from "./outline";
import { SettingsPanel } from "./settings-panel";
import { useDraft } from "./use-draft";

// The editor of a course, the same for a service and for NQSphere (docs/base-cursos.md, points 4 and 9).

/** What the editor asks the server. Given by the page, so the editor can be tried without one. */
export type EditorApi = {
  save: (courseId: string, content: unknown, keys: unknown, revision: number) => Promise<SaveResult>;
  publish: (courseId: string, revision: number) => Promise<PublishResult>;
  discard: (courseId: string) => Promise<ActionResult>;
  renew: (courseId: string, months: number | null) => Promise<ActionResult>;
};

export function CourseEditor({ scope, course, api }: { scope: CourseScope; course: EditableCourse; api: EditorApi }) {
  const router = useRouter();
  const [meta, setMeta] = useState({ version: course.version, published: course.published, hasDraft: course.hasDraft });
  const [urls, setUrls] = useState(course.urls);
  const [renewal, setRenewal] = useState(course.renewalMonths);
  const [lessonId, setLessonId] = useState<string | null>(null);
  const [blockId, setBlockId] = useState<string | null>(null);
  const [courseSettings, setCourseSettings] = useState(false);
  const [mode, setMode] = useState<"edit" | "preview">("edit");
  const [device, setDevice] = useState<"desktop" | "phone">("desktop");
  const [problems, setProblems] = useState<Problem[] | null>(null);
  const [discarding, setDiscarding] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, start] = useTransition();

  const editing = useDraft(
    course.draft,
    course.revision,
    (draft: CourseDraft, revision) => api.save(course.courseId, draft.content, draft.keys, revision),
    () => setMeta((m) => (m.hasDraft ? m : { ...m, hasDraft: true })),
  );
  const { draft, change } = editing;
  const lessons = flatLessons({ id: course.courseId, ...draft.content });
  const lesson = lessons.find((l) => l.id === lessonId) ?? lessons[0] ?? null;
  const block = lesson?.blocks.find((b) => b.id === blockId) ?? null;
  const href = COURSE_SCOPES[scope].manageHref;

  const files: EditorFiles = {
    folder: course.folder,
    urls,
    epoch: editing.epoch,
    upload: async (file) => {
      const sent = await uploadToFolder(course.folder, file);
      if ("error" in sent) return sent;
      setUrls((now) => ({ ...now, [sent.path]: URL.createObjectURL(file) }));
      return { path: sent.path, name: sent.name };
    },
  };

  // Ctrl+Z and Ctrl+Y, except while writing: there the text field undoes its own letters.
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    const key = e.key.toLowerCase();
    if (!(e.ctrlKey || e.metaKey) || (key !== "z" && key !== "y")) return;
    const target = e.target as HTMLElement;
    if (target.closest("input, textarea, select, [contenteditable=true]")) return;
    e.preventDefault();
    if (key === "y" || e.shiftKey) editing.redo();
    else editing.undo();
  });
  useEffect(() => {
    const listen = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, []);

  const pickLesson = (id: string) => {
    setLessonId(id);
    setBlockId(null);
    setCourseSettings(false);
  };
  const pickBlock = (id: string | null) => {
    setBlockId(id);
    setCourseSettings(false);
  };

  const leave = () =>
    start(async () => {
      if (!(await editing.flush())) return;
      router.push(href);
      router.refresh();
    });

  const preview = () =>
    start(async () => {
      if (await editing.flush()) setMode("preview");
    });

  const publish = () =>
    start(async () => {
      setFailure(null);
      setNotice(null);
      if (!(await editing.flush())) return;
      const missing = publishProblems(draft);
      if (missing.length) return setProblems(missing);
      const result = await api.publish(course.courseId, editing.revision.current);
      if (result.error !== undefined) {
        if (result.problems) setProblems(result.problems);
        else setFailure(result.error);
        return;
      }
      setMeta({ version: result.version + 1, published: result.version, hasDraft: false });
      setNotice(
        scope === "platform"
          ? `Version ${result.version} published. Services can't see it yet: the store comes later.`
          : `Version ${result.version} published. Learners see it now in Courses.`,
      );
    });

  const discard = () =>
    start(async () => {
      if (!(await editing.flush())) return;
      const result = await api.discard(course.courseId);
      if (result.error !== undefined) return setFailure(result.error);
      window.location.reload();
    });

  // Saved at once, apart from the draft: it is not part of a version.
  const renew = (months: number | null) =>
    start(async () => {
      setFailure(null);
      const result = await api.renew(course.courseId, months);
      if (result.error !== undefined) setFailure(result.error);
      else setRenewal(months);
    });

  const goTo = (problem: Problem) => {
    setProblems(null);
    setMode("edit");
    if (!problem.lessonId) return setCourseSettings(true);
    pickLesson(problem.lessonId);
    if (!problem.blockId) return;
    setBlockId(problem.blockId);
    setTimeout(() => document.getElementById(`edit-${problem.blockId}`)?.scrollIntoView({ block: "center" }), 50);
  };

  const pending = meta.hasDraft || editing.dirty;
  const COLUMN = "lg:h-[calc(100svh-56px)] lg:overflow-y-auto";

  return (
    <FilesContext.Provider value={files}>
      <div className="min-h-svh bg-white text-sm text-nq-ink" style={COURSE_THEMES[draft.content.theme].vars as React.CSSProperties}>
        <header className="sticky top-0 z-30 flex min-h-14 flex-wrap items-center gap-2 border-b border-nq-line bg-white px-3 py-2 sm:px-[18px]">
          <Button variant="outline" size="sm" onClick={leave} disabled={busy}>
            <ArrowLeft />
            <span className="hidden sm:inline">Courses</span>
          </Button>
          <div className="min-w-0 flex-1 basis-48">
            <p className="truncate font-medium">{draft.content.title || "Untitled course"}</p>
            <p className="flex items-center gap-1.5 truncate text-xs text-nq-ink3" aria-live="polite">
              {meta.hasDraft || editing.dirty ? `Draft of version ${meta.version}` : `Version ${meta.published}, published`}
              {editing.status === "error" ? (
                <span className="flex items-center gap-1 text-nq-bad">
                  <AlertTriangle className="size-3.5" /> Not saved
                </span>
              ) : editing.status === "saved" ? (
                <span className="flex items-center gap-1 text-nq-ok">
                  <Check className="size-3.5" /> Saved
                </span>
              ) : (
                <span className="flex items-center gap-1">
                  <CloudUpload className="size-3.5" /> Saving...
                </span>
              )}
            </p>
          </div>
          <IconButton label="Undo" disabled={!editing.canUndo} onClick={editing.undo}>
            <Undo2 className="size-4" />
          </IconButton>
          <IconButton label="Redo" disabled={!editing.canRedo} onClick={editing.redo}>
            <Redo2 className="size-4" />
          </IconButton>
          <Segmented
            options={[
              { key: "edit", label: "Edit" },
              { key: "preview", label: "Preview" },
            ]}
            value={mode}
            onChange={(next) => (next === "preview" ? preview() : setMode("edit"))}
          />
          {mode === "preview" ? (
            <span className="flex gap-1">
              <IconButton label="Computer" onClick={() => setDevice("desktop")} className={cn(device === "desktop" && "bg-nq-accbg text-nq-acc")}>
                <Monitor className="size-4" />
              </IconButton>
              <IconButton label="Phone" onClick={() => setDevice("phone")} className={cn(device === "phone" && "bg-nq-accbg text-nq-acc")}>
                <Smartphone className="size-4" />
              </IconButton>
            </span>
          ) : (
            <Button variant="outline" size="sm" aria-pressed={courseSettings} onClick={() => setCourseSettings(!courseSettings)}>
              <Settings />
              <span className="hidden sm:inline">Settings</span>
            </Button>
          )}
          {meta.published > 0 && pending && (
            <Button variant="outline" size="sm" disabled={busy} onClick={() => setDiscarding(true)}>
              Discard changes
            </Button>
          )}
          <Button size="sm" disabled={busy || !pending} onClick={publish}>
            <Rocket />
            Publish version {meta.version}
          </Button>
        </header>

        {(editing.error || failure || notice) && (
          <div className="px-4 pt-3">
            <FormError message={editing.error ?? failure} />
            <Notice message={notice} onClose={() => setNotice(null)} />
          </div>
        )}

        {mode === "preview" ? (
          <div className="flex justify-center bg-nq-page p-3">
            <iframe
              key={device}
              title="Preview of the course"
              src={`${href}/${course.courseId}/preview${lesson ? `?lesson=${lesson.id}` : ""}`}
              className={cn("h-[calc(100svh-92px)] rounded-xl border border-nq-line2 bg-white", device === "phone" ? "w-[390px] max-w-full" : "w-full")}
            />
          </div>
        ) : (
          <div className="lg:grid lg:grid-cols-[260px_minmax(0,1fr)_300px]">
            <aside className={cn("border-b border-nq-line bg-[#FAFAF8] lg:border-b-0 lg:border-r", COLUMN)}>
              <Outline draft={draft} current={lesson?.id ?? null} onSelect={pickLesson} change={change} />
            </aside>
            <div data-scroll className={COLUMN}>
              {lesson ? (
                <Canvas
                  key={lesson.id}
                  courseId={course.courseId}
                  policies={course.policies}
                  topics={course.topics}
                  draft={draft}
                  lesson={lesson}
                  chapter={lesson.chapter}
                  number={lesson.number}
                  selected={block?.id ?? null}
                  onSelect={pickBlock}
                  change={change}
                />
              ) : (
                <p className="p-8 text-nq-ink3">Add a lesson on the left to start writing.</p>
              )}
            </div>
            <aside className={cn("border-t border-nq-line lg:border-l lg:border-t-0", COLUMN)}>
              <SettingsPanel
                draft={draft}
                lesson={lesson}
                block={block}
                course={courseSettings}
                change={change}
                renewal={scope === "platform" ? renewal : undefined}
                onRenewal={renew}
              />
            </aside>
          </div>
        )}

        <Modal open={problems !== null} onClose={() => setProblems(null)} title="Before publishing">
          <p className="mb-2 text-[13px] text-nq-ink2">Learners would see these unfinished. Click one to go there.</p>
          <ul className="max-h-[50vh] space-y-1 overflow-y-auto">
            {problems?.map((p, i) => (
              <li key={i}>
                <button type="button" onClick={() => goTo(p)} className="w-full rounded-lg px-2 py-1.5 text-left text-sm hover:bg-nq-hover">
                  {p.message}
                </button>
              </li>
            ))}
          </ul>
        </Modal>

        <Modal open={discarding} onClose={() => setDiscarding(false)} title="Discard the changes?">
          <p className="mb-4 text-sm text-nq-ink2">The course goes back to version {meta.published}, the one learners see. This can&apos;t be undone.</p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDiscarding(false)}>
              Keep them
            </Button>
            <Button className="bg-nq-bad hover:bg-nq-bad/90" disabled={busy} onClick={discard}>
              Discard changes
            </Button>
          </div>
        </Modal>
      </div>
    </FilesContext.Provider>
  );
}
