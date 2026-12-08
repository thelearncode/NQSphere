"use client";

import { useRef, useState } from "react";
import {
  AlertTriangle, ArrowDown, ArrowUp, Award, Check, CheckSquare, CircleHelp, Copy, FileDown, GripVertical, Headphones,
  Heading as HeadingIcon, Image as ImageIcon, Images, Link2, ListCollapse, Lock, Minus, PanelTop, Pencil, Plus, Columns2,
  Trash2, Type, Video, type LucideIcon,
  ScrollText,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Modal } from "@/components/app-shell/modal";
import { blockProblem } from "@/lib/courses/clean";
import type { Block, CourseApi, Lesson, PolicyLinks } from "@/lib/courses/content";
import { duplicateBlock, insertBlock, changeLesson, moveBlock, removeBlock, setBlock, setKey } from "@/lib/courses/edit";
import { BLOCK_GROUPS, BLOCK_LABELS, newBlock, type BlockKind, type CourseDraft } from "@/lib/courses/kinds";
import { isGate, isRequired } from "@/lib/courses/rules";
import { HEADING_STYLE } from "@/lib/courses/themes";
import { BlockView } from "../block-view";
import type { Learner } from "../learner";
import { BlockFields, IconButton } from "./block-fields";
import { useEditorFiles } from "./files";
import type { Change } from "./use-draft";

// The canvas of the editor IS the page of the lesson (docs/base-cursos.md, point 4): a block not being written is drawn
// by the same pieces the learner sees; the one selected opens its fields in place.

const ICONS: Record<BlockKind, LucideIcon> = {
  heading: HeadingIcon,
  text: Type,
  notice: AlertTriangle,
  image: ImageIcon,
  gallery: Images,
  video: Video,
  audio: Headphones,
  file: FileDown,
  link: Link2,
  policy: ScrollText,
  columns: Columns2,
  accordion: ListCollapse,
  tabs: PanelTop,
  divider: Minus,
  question: CircleHelp,
  reflection: Pencil,
  acknowledge: CheckSquare,
  continue: Lock,
  quiz: Award,
};

const NO_ANSWER = { error: "Try it in Preview." };
const NO_API: CourseApi = { checkQuestion: async () => NO_ANSWER, gradeQuiz: async () => NO_ANSWER };
const NOTHING = { done: [], completed: [], lesson: null, picked: {}, texts: {}, scores: {} };

// The window is not on screen yet when its search box appears: focus it a moment later.
const focusSearch = (input: HTMLInputElement | null) => {
  if (input) requestAnimationFrame(() => input.focus());
};

/** The "+" between two blocks, and the catalogue it opens: a window in the middle, so it is never cut off. */
function Insert({ onAdd, last, noPolicies }: { onAdd: (kind: BlockKind) => void; last?: boolean; noPolicies: boolean }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const wanted = q.trim().toLowerCase();
  const groups = BLOCK_GROUPS.map((g) => ({
    ...g,
    kinds: g.kinds.filter((k) => BLOCK_LABELS[k].toLowerCase().includes(wanted) && !(noPolicies && k === "policy")),
  })).filter((g) => g.kinds.length);
  const close = () => {
    setOpen(false);
    setQ("");
  };
  const add = (kind: BlockKind) => {
    close();
    onAdd(kind);
  };
  return (
    <div className={cn("flex justify-center", last ? "mt-4" : "group/ins h-6 items-center")}>
      {last ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-nq-line2 py-3 text-sm text-nq-ink2 hover:bg-nq-hover"
        >
          <Plus className="size-4" /> Add a block
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          aria-label="Add a block here"
          className={cn(
            "flex size-6 items-center justify-center rounded-full border border-nq-line2 bg-white text-nq-ink3 opacity-0 hover:text-nq-ink focus:opacity-100 group-hover/ins:opacity-100",
            open && "opacity-100",
          )}
        >
          <Plus className="size-4" />
        </button>
      )}
      <Modal open={open} onClose={close} title="Add a block">
        <input
          ref={focusSearch}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter" || !groups[0]) return;
            e.preventDefault();
            add(groups[0].kinds[0]);
          }}
          placeholder="Search blocks..."
          aria-label="Search blocks"
          className="h-9 w-full rounded-md border border-nq-line2 px-3 text-sm outline-none focus:ring-1 focus:ring-ring"
        />
        {groups.map((g) => (
          <div key={g.label}>
            <p className="mb-1 mt-3 text-[11px] uppercase tracking-wide text-nq-ink3">{g.label}</p>
            <div className="grid grid-cols-2 gap-1 sm:grid-cols-3">
              {g.kinds.map((k) => {
                const Icon = ICONS[k];
                return (
                  <button key={k} type="button" onClick={() => add(k)} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[13px] hover:bg-nq-hover">
                    <Icon className="size-4 shrink-0 text-nq-ink3" strokeWidth={1.75} />
                    {BLOCK_LABELS[k]}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        {!groups.length && <p className="px-1 py-2 text-[13px] text-nq-ink3">No block with that name.</p>}
      </Modal>
    </div>
  );
}

export function Canvas({
  courseId,
  draft,
  lesson,
  chapter,
  number,
  selected,
  onSelect,
  change,
  policies,
  topics,
}: {
  courseId: string;
  /** null: this course can't link to policies (NQSphere's, or a service without them). */
  policies: PolicyLinks | null;
  /** NQSphere's: the Policy block names a topic. */
  topics: string[] | null;
  draft: CourseDraft;
  lesson: Lesson;
  chapter: string;
  number: string;
  selected: string | null;
  onSelect: (blockId: string | null) => void;
  change: Change;
}) {
  const { urls } = useEditorFiles();
  const page = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<{ from: number; to: number } | null>(null);
  const learner: Learner = { courseId, urls, policies: policies ?? {}, progress: NOTHING, update: () => {}, markDone: () => {}, api: NO_API };

  const add = (index: number, kind: BlockKind) => {
    const block = newBlock(kind);
    change((d) => insertBlock(d, lesson.id, index, block));
    onSelect(block.id);
  };

  /** Where a block dragged to this height would go. */
  const dropAt = (y: number) => {
    const frames = [...(page.current?.querySelectorAll<HTMLElement>("[data-frame]") ?? [])];
    const i = frames.findIndex((f) => {
      const box = f.getBoundingClientRect();
      return y < box.top + box.height / 2;
    });
    return i < 0 ? frames.length : i;
  };

  return (
    <div ref={page} className="mx-auto w-full max-w-[768px] px-4 pb-40 pt-6 sm:px-6">
      <div className="rounded-[18px] px-6 pb-7 pt-10 text-white sm:px-9" style={{ background: "var(--course-hero)" }}>
        <p className="text-xs uppercase tracking-wide opacity-85">
          Lesson {number} · {chapter || "Untitled chapter"}
        </p>
        <input
          aria-label="Title of the lesson"
          placeholder="Title of the lesson"
          maxLength={120}
          value={lesson.title}
          onFocus={() => onSelect(null)}
          onChange={(e) => change((d) => changeLesson(d, lesson.id, (l) => ({ ...l, title: e.target.value })), `title-${lesson.id}`)}
          style={HEADING_STYLE}
          className="mt-2 w-full rounded-md bg-transparent text-[28px] leading-tight outline-none placeholder:text-white/60 focus:bg-white/10 sm:text-[34px]"
        />
      </div>

      {lesson.blocks.map((block, i) => {
        const open = selected === block.id;
        const problem = blockProblem(block, draft.keys);
        return (
          <div key={block.id}>
            <Insert noPolicies={!policies && !topics} onAdd={(kind) => add(i, kind)} />
            {drag && drag.to === i && drag.from !== i && drag.from !== i - 1 && <div className="h-1 rounded-full bg-nq-acc" />}
            <div
              data-frame
              id={`edit-${block.id}`}
              className={cn(
                "group/block relative scroll-mt-4 rounded-xl border-2 p-2",
                open ? "border-nq-acc" : "border-transparent hover:border-nq-line2",
                drag?.from === i && "opacity-50",
              )}
            >
              <div
                className={cn(
                  "absolute -top-3.5 right-3 z-10 flex items-center rounded-lg border border-nq-line2 bg-white px-1 shadow-sm",
                  !open && "opacity-0 focus-within:opacity-100 group-hover/block:opacity-100",
                )}
              >
                <span className="px-1.5 text-[11px] text-nq-ink3">{BLOCK_LABELS[block.kind]}</span>
                <button
                  type="button"
                  aria-label="Drag to move"
                  title="Drag to move"
                  className="cursor-grab touch-none rounded p-1 text-nq-ink3 hover:bg-nq-hover active:cursor-grabbing"
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    setDrag({ from: i, to: i });
                  }}
                  onPointerMove={(e) => {
                    if (!drag) return;
                    // Near the top or the bottom, the page follows.
                    const step = e.clientY < 130 ? -16 : e.clientY > window.innerHeight - 90 ? 16 : 0;
                    if (step) (page.current?.closest("[data-scroll]") ?? window).scrollBy(0, step);
                    setDrag({ from: drag.from, to: dropAt(e.clientY) });
                  }}
                  onPointerUp={() => {
                    if (drag) change((d) => moveBlock(d, lesson.id, drag.from, drag.to > drag.from ? drag.to - 1 : drag.to));
                    setDrag(null);
                  }}
                  onPointerCancel={() => setDrag(null)}
                >
                  <GripVertical className="size-4" />
                </button>
                <IconButton label="Move up" disabled={i === 0} onClick={() => change((d) => moveBlock(d, lesson.id, i, i - 1))}>
                  <ArrowUp className="size-4" />
                </IconButton>
                <IconButton label="Move down" disabled={i === lesson.blocks.length - 1} onClick={() => change((d) => moveBlock(d, lesson.id, i, i + 1))}>
                  <ArrowDown className="size-4" />
                </IconButton>
                <IconButton label="Duplicate" onClick={() => change((d) => duplicateBlock(d, lesson.id, block.id))}>
                  <Copy className="size-4" />
                </IconButton>
                <IconButton label="Delete" onClick={() => change((d) => removeBlock(d, lesson.id, block.id))}>
                  <Trash2 className="size-4" />
                </IconButton>
                {open && (
                  <IconButton label="Done" onClick={() => onSelect(null)}>
                    <Check className="size-4" />
                  </IconButton>
                )}
              </div>

              {open ? (
                <div className="pt-2.5">
                  <BlockFields
                    block={block}
                    keys={draft.keys}
                    policies={policies}
                    topics={topics}
                    onChange={(next: Block, tag?: string) => change((d) => setBlock(d, lesson.id, next), tag)}
                    onKey={(id, key, tag) => change((d) => setKey(d, id, key), tag)}
                  />
                </div>
              ) : (
                <div className="relative">
                  {/* As the learner sees it, but nothing in it answers: the cover on top opens its fields. */}
                  <div inert className="pointer-events-none empty:hidden">
                    <BlockView block={block} learner={learner} />
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelect(block.id)}
                    aria-label={`Edit ${BLOCK_LABELS[block.kind]}`}
                    className="absolute inset-0 cursor-pointer rounded-lg"
                  />
                  {problem && (
                    <button type="button" onClick={() => onSelect(block.id)} className="relative mt-1 flex w-full items-center gap-1.5 rounded-lg bg-nq-warnbg px-3 py-1.5 text-left text-xs text-nq-warn">
                      <AlertTriangle className="size-3.5 shrink-0" />
                      {BLOCK_LABELS[block.kind]}: {problem}
                    </button>
                  )}
                </div>
              )}
              {(isGate(block) || isRequired(block)) && (
                <p className="mt-2 flex items-center gap-1.5 text-xs text-nq-ink3">
                  <Lock className="size-3.5" />
                  {isGate(block) ? "Gate: everything below waits for this" : "Required to complete the lesson"}
                </p>
              )}
            </div>
          </div>
        );
      })}
      {drag && drag.to === lesson.blocks.length && drag.from !== lesson.blocks.length - 1 && <div className="h-1 rounded-full bg-nq-acc" />}
      <Insert last noPolicies={!policies && !topics} onAdd={(kind) => add(lesson.blocks.length, kind)} />
    </div>
  );
}
