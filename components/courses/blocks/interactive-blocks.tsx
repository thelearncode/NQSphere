"use client";

import { useState, useTransition } from "react";
import { ArrowDown, Award, Check, CircleHelp, Lock, Pencil, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import type {
  AcknowledgeBlock,
  ContinueBlock,
  Question as QuestionType,
  QuestionBlock,
  QuizBlock,
  ReflectionBlock,
} from "@/lib/courses/content";
import { isGate, isRequired } from "@/lib/courses/rules";
import { HEADING_STYLE } from "@/lib/courses/themes";
import type { Learner } from "../learner";
import { StepNote } from "./step-note";

// The blocks the learner does something with (docs/base-cursos.md, point 3). Questions are marked on the server.

const NO_ANSWER = "The answer could not be checked. Try again.";

type Mark = "right" | "wrong" | undefined;

/** The choices of a question: one to pick, or several. */
function Choices({
  question,
  picked,
  onChange,
  disabled,
  mark,
}: {
  question: QuestionType;
  picked: string[];
  onChange: (picked: string[]) => void;
  disabled: boolean;
  mark: Mark;
}) {
  const several = question.mode === "multiple";
  return (
    <div role={several ? "group" : "radiogroup"} aria-label={question.question} className="space-y-2">
      {question.choices.map((c) => {
        const on = picked.includes(c.id);
        return (
          <button
            key={c.id}
            type="button"
            role={several ? "checkbox" : "radio"}
            aria-checked={on}
            disabled={disabled}
            onClick={() => onChange(several ? (on ? picked.filter((p) => p !== c.id) : [...picked, c.id]) : [c.id])}
            className={cn(
              "flex w-full items-center gap-3 rounded-[10px] border px-3.5 py-3 text-left text-[15px] leading-snug",
              !on && "border-nq-line2 enabled:hover:bg-nq-hover",
              on && !mark && "border-[color:var(--course-acc)] bg-[var(--course-accbg)]",
              on && mark === "right" && "border-nq-ok bg-nq-okbg",
              on && mark === "wrong" && "border-nq-badfill bg-nq-badbg",
            )}
          >
            <span
              className={cn(
                "flex size-[18px] shrink-0 items-center justify-center border",
                several ? "rounded-[5px]" : "rounded-full",
                on ? "border-current" : "border-nq-line2",
              )}
            >
              {on && <span className={cn("size-2.5 bg-current", several ? "rounded-[2px]" : "rounded-full")} />}
            </span>
            {c.text}
          </button>
        );
      })}
    </div>
  );
}

const CARD = "rounded-[14px] border border-nq-line2 bg-white px-5 py-5 sm:px-6";
const KICKER = "flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-[color:var(--course-acc)]";

export function Question({ block, learner }: { block: QuestionBlock; learner: Learner }) {
  const answered = learner.progress.done.includes(block.id);
  const [picked, setPicked] = useState<string[]>(learner.progress.picked[block.id] ?? []);
  const [mark, setMark] = useState<Mark>(answered ? "right" : undefined);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const explanation = learner.progress.texts[block.id];

  const check = (choice: string[]) =>
    start(async () => {
      setError("");
      const result = await learner.api.checkQuestion(learner.courseId, block.id, choice).catch(() => ({ error: NO_ANSWER }));
      if ("error" in result) return setError(result.error);
      setMark(result.right ? "right" : "wrong");
      if (!result.right) return;
      learner.update((now) => ({
        ...now,
        picked: { ...now.picked, [block.id]: choice },
        texts: { ...now.texts, [block.id]: result.explanation },
      }));
      learner.markDone(block.id);
    });

  const choose = (next: string[]) => {
    setPicked(next);
    setMark(undefined);
    // One answer: marked at once. Several: the learner says when they are done.
    if (block.mode !== "multiple") check(next);
  };

  return (
    <div className={CARD}>
      <p className={KICKER}>
        <CircleHelp className="size-4" />
        {isRequired(block) ? "Check your understanding" : "Practice"}
      </p>
      <p className="mb-3.5 mt-2 text-lg font-medium leading-snug">{block.question}</p>
      {block.mode === "multiple" && <p className="mb-2 text-[13px] text-nq-ink3">Choose all that apply.</p>}
      <Choices question={block} picked={picked} onChange={choose} disabled={pending || mark === "right"} mark={mark} />
      {block.mode === "multiple" && mark !== "right" && (
        <Button className="mt-3" disabled={pending || !picked.length} onClick={() => check(picked)}>
          {pending ? "Checking..." : "Check answer"}
        </Button>
      )}
      <div aria-live="polite">
        {mark === "right" && (
          <p className="mt-3 rounded-[10px] bg-nq-okbg px-3.5 py-3 text-[14.5px] leading-relaxed text-nq-ok">
            <strong className="font-medium">Right.</strong> {explanation}
          </p>
        )}
        {mark === "wrong" && (
          <p className="mt-3 rounded-[10px] bg-nq-badbg px-3.5 py-3 text-[14.5px] text-nq-bad">Not quite. Have another look and try again.</p>
        )}
        {error && <p className="mt-3 text-[13px] text-nq-bad">{error}</p>}
      </div>
      {isGate(block) && !answered && (
        <div className="mt-3">
          <StepNote done={false} icon={Lock}>Answer correctly to open the rest of the lesson</StepNote>
        </div>
      )}
    </div>
  );
}

export function Reflection({ block, learner }: { block: ReflectionBlock; learner: Learner }) {
  const saved = learner.progress.done.includes(block.id);
  const [text, setText] = useState(learner.progress.texts[block.id] ?? "");
  const changed = text !== (learner.progress.texts[block.id] ?? "");
  const save = () => {
    learner.update((now) => ({ ...now, texts: { ...now.texts, [block.id]: text.trim() } }));
    setText(text.trim());
    learner.markDone(block.id);
  };
  return (
    <div className="rounded-[14px] border border-nq-line2 bg-[var(--course-accbg)] px-5 py-5 sm:px-6">
      <p className={KICKER}>
        <Pencil className="size-4" />
        Reflect
      </p>
      <label htmlFor={block.id} className="mt-2 block text-[15.5px] leading-snug">
        {block.prompt}
      </label>
      <textarea
        id={block.id}
        value={text}
        maxLength={4000}
        rows={4}
        onChange={(e) => setText(e.target.value)}
        className="mt-3 w-full rounded-[10px] border border-nq-line2 bg-white px-3 py-2.5 text-[15px]"
        placeholder="Write a few lines..."
      />
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <Button disabled={!text.trim() || (saved && !changed)} onClick={save}>
          Save
        </Button>
        {saved && !changed && <StepNote done icon={Check}>Saved</StepNote>}
        <span className="text-[13px] text-nq-ink3">Sample course: kept only in this browser.</span>
      </div>
    </div>
  );
}

export function Acknowledge({ block, learner }: { block: AcknowledgeBlock; learner: Learner }) {
  const done = learner.progress.done.includes(block.id);
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={done}
      onClick={() => !done && learner.markDone(block.id)}
      className={cn("flex w-full items-start gap-3 rounded-xl border px-[18px] py-4 text-left text-[15px] leading-snug", done ? "border-nq-ok bg-nq-okbg" : "border-nq-line2 hover:bg-nq-hover")}
    >
      <span className={cn("flex size-[22px] shrink-0 items-center justify-center rounded-md border text-white", done ? "border-nq-ok bg-nq-ok" : "border-nq-line2 bg-white")}>
        {done && <Check className="size-4" />}
      </span>
      {block.text}
    </button>
  );
}

export function Continue({ block, learner }: { block: ContinueBlock; learner: Learner }) {
  if (learner.progress.done.includes(block.id)) return null;
  return (
    <div className="flex justify-center py-2">
      <button
        type="button"
        onClick={() => learner.markDone(block.id)}
        className="inline-flex items-center gap-2 rounded-full bg-[var(--course-acc)] px-6 py-2.5 text-sm font-medium text-white hover:opacity-90"
      >
        {block.label || "Continue"}
        <ArrowDown className="size-4" />
      </button>
    </div>
  );
}

export function Quiz({ block, learner }: { block: QuizBlock; learner: Learner }) {
  const passedBefore = learner.progress.done.includes(block.id);
  const best = learner.progress.scores[block.id];
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [result, setResult] = useState<{ score: number; passed: boolean; right: Record<string, boolean>; explanations: Record<string, string> } | null>(null);
  const [again, setAgain] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const complete = block.questions.every((q) => answers[q.id]?.length);
  const showQuestions = !passedBefore || result || again;

  const submit = () =>
    start(async () => {
      setError("");
      const marked = await learner.api.gradeQuiz(learner.courseId, block.id, answers).catch(() => ({ error: NO_ANSWER }));
      if ("error" in marked) return setError(marked.error);
      setResult(marked);
      learner.update((now) => ({
        ...now,
        scores: { ...now.scores, [block.id]: Math.max(marked.score, now.scores[block.id] ?? 0) },
      }));
      if (marked.passed) learner.markDone(block.id);
    });

  const retry = () => {
    setResult(null);
    setAnswers({});
    setAgain(true);
  };

  return (
    <div className={CARD}>
      <p className={KICKER}>
        <Award className="size-4" />
        Graded quiz · pass mark {block.passMark}%
      </p>
      <h3 className="mt-2 text-xl" style={HEADING_STYLE}>{block.title}</h3>

      {!showQuestions && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <StepNote done icon={Check}>Passed{best !== undefined ? ` with ${best}%` : ""}</StepNote>
          <Button variant="outline" onClick={retry}>Do it again</Button>
        </div>
      )}

      {showQuestions && (
        <>
          <ol className="mt-4 space-y-6">
            {block.questions.map((q, i) => {
              const mark: Mark = result ? (result.right[q.id] ? "right" : "wrong") : undefined;
              return (
                <li key={q.id}>
                  <p className="mb-2 flex gap-2 font-medium leading-snug">
                    <span>{i + 1}.</span>
                    <span className="flex-1">{q.question}</span>
                    {mark === "right" && <Check className="size-5 shrink-0 text-nq-ok" aria-label="Right" />}
                    {mark === "wrong" && <X className="size-5 shrink-0 text-nq-bad" aria-label="Wrong" />}
                  </p>
                  <Choices question={q} picked={answers[q.id] ?? []} onChange={(p) => setAnswers((a) => ({ ...a, [q.id]: p }))} disabled={pending || Boolean(result)} mark={mark} />
                  {result?.explanations[q.id] && <p className="mt-2 text-[13.5px] text-nq-ink2">{result.explanations[q.id]}</p>}
                </li>
              );
            })}
          </ol>
          <div className="mt-4" aria-live="polite">
            {result ? (
              <div className={cn("flex flex-wrap items-center gap-3 rounded-[10px] px-3.5 py-3 text-[14.5px]", result.passed ? "bg-nq-okbg text-nq-ok" : "bg-nq-badbg text-nq-bad")}>
                <span className="flex-1">
                  <strong className="font-medium">{result.score}%.</strong> {result.passed ? "You passed." : `You need ${block.passMark}%. Try again.`}
                </span>
                {!result.passed && <Button variant="outline" onClick={retry}>Try again</Button>}
              </div>
            ) : (
              <Button disabled={!complete || pending} onClick={submit}>
                {pending ? "Marking..." : "Submit answers"}
              </Button>
            )}
            {error && <p className="mt-2 text-[13px] text-nq-bad">{error}</p>}
          </div>
        </>
      )}
    </div>
  );
}
