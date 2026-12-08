"use client";

import { ArrowDown, ArrowUp, Check, Plus, Trash2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { RichTextEditor } from "@/components/rich-text/rich-text-editor";
import { cleanDoc, type RichDoc } from "@/lib/rich-text/doc";
import type { Block, CourseKeys, PolicyLinks, Question, QuestionKey, QuestionMode, SimpleBlock } from "@/lib/courses/content";
import { moved } from "@/lib/courses/edit";
import { BLOCK_LABELS, newBlock, newId, newQuestion, SIMPLE_KINDS, TRUE_FALSE } from "@/lib/courses/kinds";
import { HEADING_STYLE } from "@/lib/courses/themes";
import { videoSource } from "@/lib/courses/video";
import { FilePicker, PhotoPicker, useEditorFiles } from "./files";

// The block being written: what the learner reads is typed right on the page (docs/base-cursos.md, point 4). What is a
// setting (must watch, gate, pass mark...) is in the panel on the right (settings-panel.tsx).

const FIELD = "w-full rounded-md border border-nq-line2 bg-white px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-ring";
const SOUNDS = "audio/mpeg,audio/mp4,audio/ogg,audio/webm,audio/aac,.mp3,.m4a";
const DOCUMENTS = "application/pdf,image/jpeg,image/png,image/webp";

export const NO_KEY: QuestionKey = { correct: [], explanation: "" };

/** A question changed to another type keeps what still makes sense. */
export function withMode(question: Question, key: QuestionKey, mode: QuestionMode): { question: Question; key: QuestionKey } {
  if (mode === question.mode) return { question, key };
  if (mode === "truefalse") return { question: { ...question, mode, choices: TRUE_FALSE() }, key: { ...key, correct: [] } };
  const choices = question.mode === "truefalse" ? [{ id: newId(), text: "" }, { id: newId(), text: "" }] : question.choices;
  const correct = question.mode === "truefalse" ? [] : mode === "single" ? key.correct.slice(0, 1) : key.correct;
  return { question: { ...question, mode, choices }, key: { ...key, correct } };
}

export function IconButton({
  label,
  onClick,
  disabled,
  className,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn("rounded p-1 text-nq-ink3 hover:bg-nq-hover hover:text-nq-ink disabled:opacity-30", className)}
    >
      {children}
    </button>
  );
}

function Text({
  value,
  onChange,
  label,
  placeholder,
  rows,
  className,
  maxLength,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  placeholder?: string;
  rows?: number;
  className?: string;
  maxLength?: number;
}) {
  const props = {
    value,
    "aria-label": label,
    placeholder: placeholder ?? label,
    maxLength,
    className: cn(FIELD, className),
  };
  return rows ? (
    <textarea {...props} rows={rows} onChange={(e) => onChange(e.target.value)} />
  ) : (
    <input {...props} onChange={(e) => onChange(e.target.value)} />
  );
}

function Rich({ doc, onChange, label, minHeight = 90 }: { doc: RichDoc; onChange: (doc: RichDoc) => void; label: string; minHeight?: number }) {
  const { folder, urls, epoch } = useEditorFiles();
  return (
    <RichTextEditor
      key={epoch}
      initial={doc}
      links={urls}
      label={label}
      placeholder={label}
      minHeight={minHeight}
      onChange={(json) => onChange(cleanDoc(json, folder).doc)}
    />
  );
}

function QuestionFields({
  question,
  answer,
  onChange,
  onKey,
}: {
  question: Question;
  answer: QuestionKey;
  onChange: (question: Question, tag?: string) => void;
  onKey: (key: QuestionKey, tag?: string) => void;
}) {
  const several = question.mode === "multiple";
  const mark = (id: string) => {
    const on = answer.correct.includes(id);
    onKey({ ...answer, correct: several ? (on ? answer.correct.filter((c) => c !== id) : [...answer.correct, id]) : [id] });
  };
  return (
    <div className="space-y-2.5">
      <Text
        label="Question"
        rows={2}
        maxLength={500}
        value={question.question}
        onChange={(v) => onChange({ ...question, question: v }, `q-${question.id}`)}
        className="text-base font-medium"
      />
      <p className="text-xs text-nq-ink3">{several ? "Tick every right answer." : "Tick the right answer."}</p>
      {question.choices.map((choice, i) => {
        const right = answer.correct.includes(choice.id);
        return (
          <div key={choice.id} className="flex items-center gap-2">
            <button
              type="button"
              role={several ? "checkbox" : "radio"}
              aria-checked={right}
              aria-label={`Answer ${i + 1} is right`}
              onClick={() => mark(choice.id)}
              className={cn(
                "flex size-6 shrink-0 items-center justify-center border",
                several ? "rounded-md" : "rounded-full",
                right ? "border-nq-ok bg-nq-ok text-white" : "border-nq-line2 bg-white hover:border-nq-ok",
              )}
            >
              {right && <Check className="size-4" />}
            </button>
            {question.mode === "truefalse" ? (
              <span className="text-sm">{choice.text}</span>
            ) : (
              <>
                <Text
                  label={`Answer ${i + 1}`}
                  maxLength={500}
                  value={choice.text}
                  onChange={(v) =>
                    onChange(
                      { ...question, choices: question.choices.map((c) => (c.id === choice.id ? { ...c, text: v } : c)) },
                      `c-${choice.id}`,
                    )
                  }
                />
                <IconButton
                  label="Remove answer"
                  disabled={question.choices.length <= 2}
                  onClick={() => onChange({ ...question, choices: question.choices.filter((c) => c.id !== choice.id) })}
                >
                  <X className="size-4" />
                </IconButton>
              </>
            )}
          </div>
        );
      })}
      {question.mode !== "truefalse" && question.choices.length < 10 && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onChange({ ...question, choices: [...question.choices, { id: newId(), text: "" }] })}
        >
          <Plus /> Add an answer
        </Button>
      )}
      <Text
        label="Shown after a right answer (optional)"
        rows={2}
        maxLength={1000}
        value={answer.explanation}
        onChange={(v) => onKey({ ...answer, explanation: v }, `e-${question.id}`)}
      />
    </div>
  );
}

function Column({
  blocks,
  keys,
  label,
  onChange,
}: {
  blocks: SimpleBlock[];
  keys: CourseKeys;
  label: string;
  onChange: (blocks: SimpleBlock[], tag?: string) => void;
}) {
  return (
    <div className="min-w-0 space-y-3 rounded-lg border border-dashed border-nq-line2 p-2.5">
      <p className="text-xs text-nq-ink3">{label}</p>
      {blocks.map((b, i) => (
        <div key={b.id} className="space-y-1.5">
          <div className="flex items-center gap-0.5 text-xs text-nq-ink3">
            <span className="flex-1">{BLOCK_LABELS[b.kind]}</span>
            <IconButton label="Move up" disabled={i === 0} onClick={() => onChange(moved(blocks, i, i - 1))}>
              <ArrowUp className="size-3.5" />
            </IconButton>
            <IconButton label="Move down" disabled={i === blocks.length - 1} onClick={() => onChange(moved(blocks, i, i + 1))}>
              <ArrowDown className="size-3.5" />
            </IconButton>
            <IconButton label="Remove" onClick={() => onChange(blocks.filter((x) => x.id !== b.id))}>
              <Trash2 className="size-3.5" />
            </IconButton>
          </div>
          <BlockFields
            block={b}
            keys={keys}
            nested
            onChange={(next, tag) => onChange(blocks.map((x) => (x.id === b.id ? (next as SimpleBlock) : x)), tag)}
            onKey={() => {}}
          />
        </div>
      ))}
      {blocks.length < 12 && (
        <select
          aria-label={`Add to the ${label.toLowerCase()}`}
          value=""
          onChange={(e) => onChange([...blocks, newBlock(e.target.value as SimpleBlock["kind"]) as SimpleBlock])}
          className={cn(FIELD, "text-nq-ink2")}
        >
          <option value="" disabled>
            + Add...
          </option>
          {SIMPLE_KINDS.map((k) => (
            <option key={k} value={k}>
              {BLOCK_LABELS[k]}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}

export function BlockFields({
  block,
  keys,
  nested,
  onChange,
  onKey,
  policies,
  topics,
}: {
  block: Block;
  keys: CourseKeys;
  /** For the "Policy" block, which never goes inside a column. */
  policies?: PolicyLinks | null;
  /** NQSphere's courses: the "Policy" block names a topic, and each service sees its own policy. */
  topics?: string[] | null;
  /** Inside a column: it has no panel, so the choices of the panel that it needs show here. */
  nested?: boolean;
  onChange: (block: Block, tag?: string) => void;
  onKey: (questionId: string, key: QuestionKey, tag?: string) => void;
}) {
  // One undo per field being typed.
  const typed = <B extends Block>(b: B, field: string) => onChange(b, `${b.id}-${field}`);

  switch (block.kind) {
    case "heading":
      return (
        <input
          aria-label="Heading"
          placeholder="Heading"
          maxLength={200}
          value={block.text}
          onChange={(e) => typed({ ...block, text: e.target.value }, "text")}
          style={HEADING_STYLE}
          className={cn(FIELD, "text-2xl")}
        />
      );
    case "text":
      return <Rich label="Write here" doc={block.doc} onChange={(doc) => typed({ ...block, doc }, "doc")} />;
    case "notice":
      return (
        <div className="space-y-2">
          <div className="flex gap-1.5">
            {(["info", "important", "warning"] as const).map((tone) => (
              <button
                key={tone}
                type="button"
                aria-pressed={block.tone === tone}
                onClick={() => onChange({ ...block, tone })}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs capitalize",
                  block.tone === tone ? "border-nq-ink bg-nq-ink text-white" : "border-nq-line2 text-nq-ink2",
                )}
              >
                {tone}
              </button>
            ))}
          </div>
          <Rich label="Text of the notice" minHeight={60} doc={block.doc} onChange={(doc) => typed({ ...block, doc }, "doc")} />
        </div>
      );
    case "image":
      return (
        <div className="space-y-2">
          <PhotoPicker value={block.file} onChange={(file) => onChange({ ...block, file })} />
          <Text label="Description for screen readers" maxLength={200} value={block.alt} onChange={(alt) => typed({ ...block, alt }, "alt")} />
          <Text label="Caption (optional)" maxLength={300} value={block.caption} onChange={(caption) => typed({ ...block, caption }, "caption")} />
        </div>
      );
    case "gallery": {
      const set = (pictures: typeof block.pictures) => onChange({ ...block, pictures });
      return (
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            {block.pictures.map((p, i) => (
              <div key={p.id} className="space-y-1.5 rounded-lg border border-nq-line p-2">
                <div className="flex items-center gap-0.5 text-xs text-nq-ink3">
                  <span className="flex-1">Photo {i + 1}</span>
                  <IconButton label="Move earlier" disabled={i === 0} onClick={() => set(moved(block.pictures, i, i - 1))}>
                    <ArrowUp className="size-3.5" />
                  </IconButton>
                  <IconButton label="Remove photo" onClick={() => set(block.pictures.filter((x) => x.id !== p.id))}>
                    <Trash2 className="size-3.5" />
                  </IconButton>
                </div>
                <PhotoPicker value={p.file} onChange={(file) => set(block.pictures.map((x) => (x.id === p.id ? { ...x, file } : x)))} />
                <Text
                  label="Description for screen readers"
                  maxLength={200}
                  value={p.alt}
                  onChange={(alt) => typed({ ...block, pictures: block.pictures.map((x) => (x.id === p.id ? { ...x, alt } : x)) }, `a${p.id}`)}
                />
                <Text
                  label="Caption (optional)"
                  maxLength={300}
                  value={p.caption}
                  onChange={(caption) => typed({ ...block, pictures: block.pictures.map((x) => (x.id === p.id ? { ...x, caption } : x)) }, `c${p.id}`)}
                />
              </div>
            ))}
          </div>
          {block.pictures.length < 12 && (
            <Button type="button" variant="outline" size="sm" onClick={() => set([...block.pictures, { id: newId(), file: null, alt: "", caption: "" }])}>
              <Plus /> Add a photo
            </Button>
          )}
        </div>
      );
    }
    case "video": {
      const source = videoSource(block.url);
      return (
        <div className="space-y-2">
          <Text label="YouTube or Vimeo link" maxLength={2000} value={block.url} onChange={(url) => typed({ ...block, url }, "url")} />
          {block.url && (
            <p className={cn("text-[13px]", source ? "text-nq-ok" : "text-nq-bad")}>
              {source ? `${source.provider === "youtube" ? "YouTube" : "Vimeo"} video found.` : "That is not a YouTube or Vimeo video."}
            </p>
          )}
          {source && (
            <iframe src={source.embedUrl} title="Video" className="aspect-video w-full rounded-[14px] bg-black" allow="fullscreen; encrypted-media" />
          )}
          <Text label="Caption under the video (optional)" maxLength={300} value={block.caption} onChange={(caption) => typed({ ...block, caption }, "caption")} />
          <p className="text-xs text-nq-ink3">On YouTube use “Unlisted”: a private video can&apos;t be shown.</p>
        </div>
      );
    }
    case "audio":
      return (
        <div className="space-y-2">
          <Text label="Title of the sound" maxLength={200} value={block.title} onChange={(title) => typed({ ...block, title }, "title")} />
          <FilePicker label="Choose a sound (MP3, M4A)" accept={SOUNDS} value={block.file} onChange={(file) => onChange({ ...block, file })} />
        </div>
      );
    case "file":
      return (
        <div className="space-y-2">
          <Text label="Name the learner sees" maxLength={200} value={block.label} onChange={(label) => typed({ ...block, label }, "label")} />
          <FilePicker label="Choose a PDF or photo" accept={DOCUMENTS} value={block.file} onChange={(file) => onChange({ ...block, file })} />
        </div>
      );
    case "link":
      return (
        <div className="space-y-2">
          <Text label="Address (https://...)" maxLength={2000} value={block.url} onChange={(url) => typed({ ...block, url }, "url")} />
          <Text label="Title" maxLength={200} value={block.title} onChange={(title) => typed({ ...block, title }, "title")} />
          <Text label="Description (optional)" maxLength={300} value={block.description} onChange={(description) => typed({ ...block, description }, "description")} />
        </div>
      );
    case "divider":
      return <p className="py-2 text-center text-nq-ink3">• • •</p>;
    case "policy": {
      if (topics) {
        return (
          <div className="space-y-2">
            <input
              aria-label="What the policy is about"
              placeholder="What the policy is about, e.g. Sleep and rest"
              list={`topics-${block.id}`}
              maxLength={120}
              value={block.topic ?? ""}
              onChange={(e) => typed({ ...block, topic: e.target.value }, "topic")}
              className={FIELD}
            />
            <datalist id={`topics-${block.id}`}>
              {topics.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
            <p className="text-xs text-nq-ink3">
              Each service sees its own policy about this. Which one is chosen in Platform &gt; Services &gt; the service.
            </p>
          </div>
        );
      }
      const choices = Object.entries(policies ?? {});
      return (
        <div className="space-y-2">
          <select
            aria-label="Policy"
            value={block.policyId}
            onChange={(e) => onChange({ ...block, policyId: e.target.value })}
            className={FIELD}
          >
            <option value="">Choose a policy...</option>
            {block.policyId && !policies?.[block.policyId] && <option value={block.policyId}>A policy that is no longer in force</option>}
            {choices.map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
          {!choices.length && <p className="text-xs text-nq-ink3">No policy is in force yet. Publish one in Governance &gt; Policies.</p>}
        </div>
      );
    }
    case "columns":
      return (
        <div className={cn("grid gap-3", !nested && "md:grid-cols-2")}>
          <Column label="Left column" keys={keys} blocks={block.left} onChange={(left, tag) => onChange({ ...block, left }, tag)} />
          <Column label="Right column" keys={keys} blocks={block.right} onChange={(right, tag) => onChange({ ...block, right }, tag)} />
        </div>
      );
    case "accordion":
    case "tabs": {
      const set = (parts: typeof block.parts, tag?: string) => onChange({ ...block, parts }, tag);
      return (
        <div className="space-y-3">
          {block.parts.map((part, i) => (
            <div key={part.id} className="space-y-1.5 rounded-lg border border-nq-line p-2.5">
              <div className="flex items-center gap-1">
                <Text
                  label={`Title of part ${i + 1}`}
                  maxLength={200}
                  value={part.title}
                  onChange={(title) => set(block.parts.map((p) => (p.id === part.id ? { ...p, title } : p)), `t${part.id}`)}
                />
                <IconButton label="Move up" disabled={i === 0} onClick={() => set(moved(block.parts, i, i - 1))}>
                  <ArrowUp className="size-4" />
                </IconButton>
                <IconButton label="Move down" disabled={i === block.parts.length - 1} onClick={() => set(moved(block.parts, i, i + 1))}>
                  <ArrowDown className="size-4" />
                </IconButton>
                <IconButton label="Remove part" disabled={block.parts.length <= 1} onClick={() => set(block.parts.filter((p) => p.id !== part.id))}>
                  <Trash2 className="size-4" />
                </IconButton>
              </div>
              <Rich
                label="Text of this part"
                minHeight={60}
                doc={part.doc}
                onChange={(doc) => set(block.parts.map((p) => (p.id === part.id ? { ...p, doc } : p)), `d${part.id}`)}
              />
            </div>
          ))}
          {block.parts.length < 12 && (
            <Button type="button" variant="outline" size="sm" onClick={() => set([...block.parts, { id: newId(), title: "", doc: { type: "doc", content: [] } }])}>
              <Plus /> Add a part
            </Button>
          )}
        </div>
      );
    }
    case "question":
      return (
        <QuestionFields
          question={block}
          answer={keys[block.id] ?? NO_KEY}
          onChange={(q, tag) => onChange({ ...block, ...q }, tag)}
          onKey={(key, tag) => onKey(block.id, key, tag)}
        />
      );
    case "reflection":
      return <Text label="What should they think and write about?" rows={3} maxLength={1000} value={block.prompt} onChange={(prompt) => typed({ ...block, prompt }, "prompt")} />;
    case "acknowledge":
      return (
        <Text
          label="What they confirm (e.g. I have read and understood the policy)"
          rows={2}
          maxLength={1000}
          value={block.text}
          onChange={(text) => typed({ ...block, text }, "text")}
        />
      );
    case "continue":
      return <Text label="Text of the button (default: Continue)" maxLength={80} value={block.label} onChange={(label) => typed({ ...block, label }, "label")} />;
    case "quiz": {
      const set = (questions: Question[], tag?: string) => onChange({ ...block, questions }, tag);
      return (
        <div className="space-y-3">
          <Text label="Title of the quiz" maxLength={200} value={block.title} onChange={(title) => typed({ ...block, title }, "title")} />
          {block.questions.map((q, i) => (
            <div key={q.id} className="space-y-2 rounded-lg border border-nq-line p-3">
              <div className="flex items-center gap-1">
                <span className="flex-1 text-[13px] font-medium">Question {i + 1}</span>
                <select
                  aria-label={`Type of question ${i + 1}`}
                  value={q.mode}
                  onChange={(e) => {
                    const next = withMode(q, keys[q.id] ?? NO_KEY, e.target.value as QuestionMode);
                    onKey(q.id, next.key);
                    set(block.questions.map((x) => (x.id === q.id ? next.question : x)));
                  }}
                  className="rounded-md border border-nq-line2 bg-white px-2 py-1 text-xs"
                >
                  <option value="single">One answer</option>
                  <option value="multiple">Several answers</option>
                  <option value="truefalse">True / false</option>
                </select>
                <IconButton label="Move up" disabled={i === 0} onClick={() => set(moved(block.questions, i, i - 1))}>
                  <ArrowUp className="size-4" />
                </IconButton>
                <IconButton label="Move down" disabled={i === block.questions.length - 1} onClick={() => set(moved(block.questions, i, i + 1))}>
                  <ArrowDown className="size-4" />
                </IconButton>
                <IconButton label="Remove question" onClick={() => set(block.questions.filter((x) => x.id !== q.id))}>
                  <Trash2 className="size-4" />
                </IconButton>
              </div>
              <QuestionFields
                question={q}
                answer={keys[q.id] ?? NO_KEY}
                onChange={(next, tag) => set(block.questions.map((x) => (x.id === q.id ? next : x)), tag)}
                onKey={(key, tag) => onKey(q.id, key, tag)}
              />
            </div>
          ))}
          {block.questions.length < 40 && (
            <Button type="button" variant="outline" size="sm" onClick={() => set([...block.questions, newQuestion()])}>
              <Plus /> Add a question
            </Button>
          )}
        </div>
      );
    }
    default: {
      // A new kind of block without its fields does not compile.
      const missing: never = block;
      return missing;
    }
  }
}
