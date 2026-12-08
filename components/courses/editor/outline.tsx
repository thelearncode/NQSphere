"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { addChapter, addLesson, moveChapter, moveLesson, removeChapter, removeLesson, renameChapter } from "@/lib/courses/edit";
import { newLesson, type CourseDraft } from "@/lib/courses/kinds";
import { IconButton } from "./block-fields";
import type { Change } from "./use-draft";

// Chapters and lessons, on the left of the editor. Deleting needs no question: Undo brings it back.

export function Outline({
  draft,
  current,
  onSelect,
  change,
}: {
  draft: CourseDraft;
  current: string | null;
  onSelect: (lessonId: string) => void;
  change: Change;
}) {
  const chapters = draft.content.chapters;
  const add = (chapterId: string | null) => {
    const lesson = newLesson();
    change((d) => (chapterId ? addLesson(d, chapterId, lesson) : addChapter(d, lesson)));
    onSelect(lesson.id);
  };
  return (
    <nav aria-label="Course outline" className="p-3 text-[13px]">
      {chapters.map((chapter, ci) => (
        <div key={chapter.id} className="mb-3">
          <div className="group/ch flex items-center gap-0.5">
            <span className="text-nq-ink3">{ci + 1}</span>
            <input
              aria-label={`Title of chapter ${ci + 1}`}
              placeholder="Chapter"
              maxLength={120}
              value={chapter.title}
              onChange={(e) => change((d) => renameChapter(d, chapter.id, e.target.value), `chapter-${chapter.id}`)}
              className="min-w-0 flex-1 rounded-md bg-transparent px-1.5 py-1 font-medium outline-none hover:bg-nq-hover focus:bg-white focus:ring-1 focus:ring-ring"
            />
            <IconButton label="Move chapter up" disabled={ci === 0} onClick={() => change((d) => moveChapter(d, ci, ci - 1))}>
              <ArrowUp className="size-3.5" />
            </IconButton>
            <IconButton label="Move chapter down" disabled={ci === chapters.length - 1} onClick={() => change((d) => moveChapter(d, ci, ci + 1))}>
              <ArrowDown className="size-3.5" />
            </IconButton>
            <IconButton label="Delete chapter and its lessons" onClick={() => change((d) => removeChapter(d, chapter.id))}>
              <Trash2 className="size-3.5" />
            </IconButton>
          </div>
          {chapter.lessons.map((lesson) => {
            const on = lesson.id === current;
            return (
              <div key={lesson.id} className={cn("flex items-center rounded-lg", on ? "bg-white ring-1 ring-nq-line" : "hover:bg-nq-hover")}>
                <button
                  type="button"
                  aria-current={on ? "page" : undefined}
                  onClick={() => onSelect(lesson.id)}
                  className={cn("min-w-0 flex-1 truncate px-2.5 py-1.5 text-left", on ? "font-medium" : "text-nq-ink2")}
                >
                  {lesson.title || "Untitled lesson"}
                </button>
                {on && (
                  <>
                    <IconButton label="Move lesson up" onClick={() => change((d) => moveLesson(d, lesson.id, -1))}>
                      <ArrowUp className="size-3.5" />
                    </IconButton>
                    <IconButton label="Move lesson down" onClick={() => change((d) => moveLesson(d, lesson.id, 1))}>
                      <ArrowDown className="size-3.5" />
                    </IconButton>
                    <IconButton label="Delete lesson" onClick={() => change((d) => removeLesson(d, lesson.id))}>
                      <Trash2 className="size-3.5" />
                    </IconButton>
                  </>
                )}
              </div>
            );
          })}
          <button type="button" onClick={() => add(chapter.id)} className="mt-0.5 flex items-center gap-1.5 px-2.5 py-1 text-nq-acc">
            <Plus className="size-3.5" /> Add lesson
          </button>
        </div>
      ))}
      <button type="button" onClick={() => add(null)} className="flex items-center gap-1.5 px-1 py-1 text-nq-acc">
        <Plus className="size-3.5" /> Add chapter
      </button>
    </nav>
  );
}
