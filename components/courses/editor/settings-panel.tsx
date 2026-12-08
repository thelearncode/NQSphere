"use client";

import { cn } from "@/lib/utils";
import { Field, selectClass, textareaClass } from "@/components/app-shell/form-parts";
import { Segmented } from "@/components/app-shell/segmented";
import { Input } from "@/components/ui/input";
import { RenewalField } from "@/components/courses/renewal-field";
import { QUALITY_AREAS } from "@/lib/courses/clean";
import type { Block, CourseContent, CourseTheme, Lesson, QuestionMode } from "@/lib/courses/content";
import { changeLesson, setBlock, setKey } from "@/lib/courses/edit";
import { BLOCK_LABELS, type CourseDraft } from "@/lib/courses/kinds";
import { COURSE_THEMES } from "@/lib/courses/themes";
import { NO_KEY, withMode } from "./block-fields";
import { PhotoPicker } from "./files";
import type { Change } from "./use-draft";

// The panel on the right of the editor: the settings of the block selected, of the lesson, or of the course.

function Switch({ label, hint, on, onChange, disabled }: { label: string; hint?: string; on: boolean; onChange: (on: boolean) => void; disabled?: boolean }) {
  return (
    <div className="flex items-start gap-3 border-t border-nq-line py-3">
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-medium">{label}</p>
        {hint && <p className="text-xs text-nq-ink3">{hint}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!on)}
        className={cn("relative h-5 w-9 shrink-0 rounded-full transition-colors disabled:opacity-50", on ? "bg-nq-acc" : "bg-nq-line2")}
      >
        <span className={cn("absolute top-0.5 size-4 rounded-full bg-white transition-all", on ? "left-[18px]" : "left-0.5")} />
      </button>
    </div>
  );
}

function BlockSettings({ lessonId, block, draft, change }: { lessonId: string; block: Block; draft: CourseDraft; change: Change }) {
  const set = (next: Block, tag?: string) => change((d) => setBlock(d, lessonId, next), tag);

  /** "Must do it" and "gate", for the blocks the learner does something with. A gate is always required. */
  const steps = (b: Extract<Block, { required: boolean }>, must: string, hint: string) => (
    <>
      <Switch label={must} hint={hint} on={b.required || b.gate} disabled={b.gate} onChange={(required) => set({ ...b, required })} />
      <Switch label="Gate" hint="Everything below stays closed until this is done." on={b.gate} onChange={(gate) => set({ ...b, gate })} />
    </>
  );

  switch (block.kind) {
    case "video":
      return steps(block, "Learner must watch it", "The lesson does not complete until 90% has been played.");
    case "reflection":
      return steps(block, "Learner must write", "The lesson does not complete without it.");
    case "question":
      return (
        <>
          <Field label="Type" htmlFor="q-type" className="mb-3">
            <select
              id="q-type"
              value={block.mode}
              className={selectClass}
              onChange={(e) => {
                const next = withMode(block, draft.keys[block.id] ?? NO_KEY, e.target.value as QuestionMode);
                change((d) => setKey(setBlock(d, lessonId, { ...block, ...next.question }), block.id, next.key));
              }}
            >
              <option value="single">One right answer</option>
              <option value="multiple">Several right answers</option>
              <option value="truefalse">True / false</option>
            </select>
          </Field>
          {steps(block, "Learner must answer correctly", "Off: practice only.")}
        </>
      );
    case "acknowledge":
      return <Switch label="Gate" hint="Everything below waits until they tick it." on={block.gate} onChange={(gate) => set({ ...block, gate })} />;
    case "quiz":
      return (
        <>
          <Field label="Pass mark (%)" htmlFor="pass" className="mb-3">
            <Input
              id="pass"
              type="number"
              min={1}
              max={100}
              value={block.passMark}
              onChange={(e) => set({ ...block, passMark: Math.min(100, Math.max(1, Math.round(Number(e.target.value)) || 1)) }, `pass-${block.id}`)}
            />
          </Field>
          <Switch label="Gate" hint="Everything below waits until they pass." on={block.gate} onChange={(gate) => set({ ...block, gate })} />
        </>
      );
    case "image":
      return (
        <Field label="Size" htmlFor="size">
          <Segmented
            options={[
              { key: "narrow", label: "Narrow" },
              { key: "page", label: "Page" },
              { key: "wide", label: "Wide" },
            ]}
            value={block.width}
            onChange={(width) => set({ ...block, width })}
          />
        </Field>
      );
    case "continue":
      return <p className="text-[13px] text-nq-ink2">The rest of the page waits until they press it.</p>;
    case "policy":
      return <p className="text-[13px] text-nq-ink2">It opens the version in force on the day they read it.</p>;
    default:
      return <p className="text-[13px] text-nq-ink2">Write directly on the page.</p>;
  }
}

/** undefined: not set here (a service says it in Training > What we ask for). */
type RenewalProps = { renewal?: number | null; onRenewal: (months: number | null) => void };

/** How often the course has to be done again. Saved on leaving the field. */
function Renewal({ renewal, onRenewal }: { renewal: number | null; onRenewal: (months: number | null) => void }) {
  return (
    <div className="border-t border-nq-line pt-3">
      <Field label="Done again every" htmlFor="renewal" hint="Empty: the certificate never expires. It applies at once, without publishing.">
        <RenewalField id="renewal" initial={renewal} onDone={(months) => months !== renewal && onRenewal(months)} />
      </Field>
    </div>
  );
}

function CourseSettings({ content, change, renewal, onRenewal }: { content: CourseContent; change: Change } & RenewalProps) {
  const set = (next: Partial<CourseContent>, tag?: string) => change((d) => ({ ...d, content: { ...d.content, ...next } }), tag);
  return (
    <div className="space-y-3.5">
      <Field label="Title" htmlFor="course-title">
        <Input id="course-title" maxLength={120} value={content.title} onChange={(e) => set({ title: e.target.value }, "course-title")} />
      </Field>
      <Field label="Short description" htmlFor="course-summary">
        <textarea id="course-summary" maxLength={300} value={content.summary} onChange={(e) => set({ summary: e.target.value }, "course-summary")} className={textareaClass} />
      </Field>
      <div className="space-y-1.5">
        <p className="text-[13px] text-nq-ink2">Picture of the course (16:9)</p>
        <PhotoPicker value={content.cover} maxWidth={1280} onChange={(cover) => set({ cover })} />
      </div>
      <div className="space-y-1.5">
        <p className="text-[13px] text-nq-ink2">Look of the course</p>
        <Segmented
          options={(Object.keys(COURSE_THEMES) as CourseTheme[]).map((key) => ({ key, label: COURSE_THEMES[key].label }))}
          value={content.theme}
          onChange={(theme) => set({ theme })}
        />
      </div>
      <Switch label="Lessons in order" hint="A lesson opens when the ones before it are completed." on={content.inOrder} onChange={(inOrder) => set({ inOrder })} />
      <div role="group" aria-labelledby="areas" className="border-t border-nq-line pt-3">
        <p id="areas" className="mb-1.5 text-[13px] text-nq-ink2">Quality areas</p>
        <div className="flex flex-wrap gap-1.5">
          {QUALITY_AREAS.map((area) => {
            const on = content.areas.includes(area);
            return (
              <button
                key={area}
                type="button"
                aria-pressed={on}
                onClick={() => set({ areas: QUALITY_AREAS.filter((a) => (a === area ? !on : content.areas.includes(a))) })}
                className={cn("rounded-full border px-2.5 py-1 text-xs", on ? "border-nq-ink bg-nq-ink text-white" : "border-nq-line2 text-nq-ink2")}
              >
                {area}
              </button>
            );
          })}
        </div>
      </div>
      {renewal !== undefined && <Renewal renewal={renewal} onRenewal={onRenewal} />}
    </div>
  );
}

export function SettingsPanel({
  draft,
  lesson,
  block,
  course,
  change,
  renewal,
  onRenewal,
}: {
  draft: CourseDraft;
  lesson: Lesson | null;
  block: Block | null;
  /** Show the settings of the course instead. */
  course: boolean;
  change: Change;
} & RenewalProps) {
  const title = course || !lesson ? "Course settings" : block ? BLOCK_LABELS[block.kind] : "Lesson";
  return (
    <div className="p-4">
      <h2 className="mb-3 text-sm font-medium">{title}</h2>
      {course || !lesson ? (
        <CourseSettings content={draft.content} change={change} renewal={renewal} onRenewal={onRenewal} />
      ) : block ? (
        <BlockSettings key={block.id} lessonId={lesson.id} block={block} draft={draft} change={change} />
      ) : (
        <>
          <Field label="Minutes it takes" htmlFor="minutes">
            <Input
              id="minutes"
              type="number"
              min={1}
              max={600}
              value={lesson.minutes}
              onChange={(e) =>
                change(
                  (d) => changeLesson(d, lesson.id, (l) => ({ ...l, minutes: Math.min(600, Math.max(1, Math.round(Number(e.target.value)) || 1)) })),
                  `minutes-${lesson.id}`,
                )
              }
            />
          </Field>
          <p className="mt-3 text-[13px] text-nq-ink3">Click a block on the page to change it.</p>
        </>
      )}
    </div>
  );
}
