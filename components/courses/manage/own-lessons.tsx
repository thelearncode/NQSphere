"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/app-shell/modal";
import { Field, FormError, Notice } from "@/components/app-shell/form-parts";
import { Pill } from "@/components/app-shell/page-parts";
import { useAction } from "@/components/app-shell/use-action";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
import { BlockFields, IconButton } from "@/components/courses/editor/block-fields";
import { FilesContext, type EditorFiles } from "@/components/courses/editor/files";
import type { Block, Lesson, PolicyLinks } from "@/lib/courses/content";
import { moved } from "@/lib/courses/edit";
import { BLOCK_LABELS, newBlock } from "@/lib/courses/kinds";
import { OWN_KINDS, OWN_LESSON_ID } from "@/lib/courses/own-lesson";
import { saveOwnLesson } from "@/lib/courses/own-lesson-actions";
import type { GivenCourse } from "@/lib/courses/own-lesson-read";

// The NQSphere courses a service has, and the page of its own it can add at the end of each. The fields are the ones of
// the course editor; this page has no files and no questions.

const COLUMNS: ListColumn[] = [
  { key: "course", label: "Course" },
  { key: "page", label: "Our own page" },
  { key: "buttons", label: "", align: "right" },
];

const NO_FILES: EditorFiles = { folder: "none/", urls: {}, epoch: 0, upload: async () => ({ error: "No files here." }) };

export function OwnLessons({ courses, policies }: { courses: GivenCourse[]; policies: PolicyLinks | null }) {
  const [writing, setWriting] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const course = courses.find((c) => c.id === writing) ?? null;

  const rows: ListRow[] = courses.map((c) => ({
    id: c.id,
    onClick: () => setWriting(c.id),
    cells: {
      course: { value: c.title },
      page: {
        value: c.lesson ? c.lesson.title : "None",
        show: c.lesson ? <Pill tone="ok">{c.lesson.title}</Pill> : <span className="text-nq-ink3">None</span>,
      },
      buttons: {
        show: (
          <Button size="sm" variant="outline" onClick={() => setWriting(c.id)}>
            {c.lesson ? "Edit our page" : "Add our page"}
          </Button>
        ),
      },
    },
  }));

  return (
    <section className="mt-8">
      <h2 className="text-base font-medium">From NQSphere</h2>
      <p className="mb-2 text-[13px] text-nq-ink3">
        You can&apos;t change these courses, but you can end each one with a page of your own.
      </p>
      <Notice message={notice} onClose={() => setNotice(null)} />
      <DataList id="given-courses" columns={COLUMNS} rows={rows} noun={["course", "courses"]} empty="" />
      <Modal open={course !== null} onClose={() => setWriting(null)} title={course ? `Our page: ${course.title}` : ""} reading>
        {course && (
          <LessonForm
            key={course.id}
            course={course}
            policies={policies}
            onDone={(message) => {
              setWriting(null);
              setNotice(message);
            }}
          />
        )}
      </Modal>
    </section>
  );
}

function LessonForm({
  course,
  policies,
  onDone,
}: {
  course: GivenCourse;
  policies: PolicyLinks | null;
  onDone: (message: string) => void;
}) {
  const [lesson, setLesson] = useState<Lesson>(
    course.lesson ?? { id: OWN_LESSON_ID, title: "How we do it here", minutes: 5, blocks: [] },
  );
  const { pending, error, run } = useAction();
  const setBlocks = (blocks: Block[]) => setLesson((old) => ({ ...old, blocks }));
  const kinds = OWN_KINDS.filter((k) => k !== "policy" || policies);

  return (
    <FilesContext.Provider value={NO_FILES}>
      <div className="space-y-3.5 text-left">
        <div className="max-h-[60vh] space-y-3.5 overflow-y-auto pr-1">
          <Field label="Title of the page" htmlFor="own-title">
            <Input
              id="own-title"
              maxLength={120}
              value={lesson.title}
              onChange={(e) => setLesson({ ...lesson, title: e.target.value })}
            />
          </Field>
          {lesson.blocks.map((block, i) => (
            <div key={block.id} className="rounded-lg border border-nq-line p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs uppercase tracking-wide text-nq-ink3">{BLOCK_LABELS[block.kind]}</span>
                <span className="flex">
                  <IconButton label="Move up" disabled={i === 0} onClick={() => setBlocks(moved(lesson.blocks, i, i - 1))}>
                    <ArrowUp className="size-4" />
                  </IconButton>
                  <IconButton
                    label="Move down"
                    disabled={i === lesson.blocks.length - 1}
                    onClick={() => setBlocks(moved(lesson.blocks, i, i + 1))}
                  >
                    <ArrowDown className="size-4" />
                  </IconButton>
                  <IconButton label="Delete" onClick={() => setBlocks(lesson.blocks.filter((b) => b.id !== block.id))}>
                    <Trash2 className="size-4" />
                  </IconButton>
                </span>
              </div>
              <BlockFields
                block={block}
                keys={{}}
                policies={policies}
                onChange={(next) => setLesson((old) => ({ ...old, blocks: old.blocks.map((b) => (b.id === next.id ? next : b)) }))}
                onKey={() => {}}
              />
            </div>
          ))}
          <div className="flex flex-wrap gap-1.5">
            {kinds.map((kind) => (
              <Button key={kind} type="button" size="sm" variant="outline" onClick={() => setBlocks([...lesson.blocks, newBlock(kind)])}>
                <Plus strokeWidth={1.75} /> {BLOCK_LABELS[kind]}
              </Button>
            ))}
          </div>
        </div>
        <FormError message={error} />
        <div className="flex justify-end">
          <Button type="button" disabled={pending} onClick={() => run(() => saveOwnLesson(course.id, lesson), onDone)}>
            {pending ? "Saving..." : "Save"}
          </Button>
        </div>
      </div>
    </FilesContext.Provider>
  );
}
