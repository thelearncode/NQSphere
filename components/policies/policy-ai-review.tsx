"use client";

import { useCallback, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Check, ExternalLink } from "lucide-react";
import type { Editor } from "@tiptap/react";
import { Button } from "@/components/ui/button";
import { Panel, Pill } from "@/components/app-shell/page-parts";
import { FormError, textareaClass } from "@/components/app-shell/form-parts";
import { RichTextEditor } from "@/components/rich-text/rich-text-editor";
import { AiButton, AiMark } from "@/components/ai/ai-button";
import { AiStartWindow, type AiOption } from "@/components/ai/ai-start-window";
import { audText, type AiDepth } from "@/lib/ai/depth";
import { saveDraft } from "@/lib/policies/actions";
import { runAiReview, saveAiMarks } from "@/lib/policies/ai-actions";
import { applyChange, hasLine, withoutNumber } from "@/lib/policies/ai-places";
import { KIND_LABEL, type AiReview, type Suggestion } from "@/lib/policies/ai-review";
import type { Part, PolicyKind } from "@/lib/policies/types";
import { EMPTY_DOC, type RichDoc } from "@/lib/rich-text/doc";

// The AI review of a policy: on the left the policy of the service, which they can type in; on the right what the AI
// suggests and why, which is only read. Accepting a suggestion shows its text to change it first. Nothing is published
// from here (Irene, 09/12/2026): the changes go to the draft, and closing goes straight to it, to read it through and
// publish it as usual.

const TONE = { law: "bad", recommended: "warn", note: undefined, wording: undefined } as const;

/** A mark of "added" only counts while the text is still there (the draft may have been discarded or changed). */
function stillThere(s: Suggestion, docs: RichDoc[]): Suggestion {
  if (s.mark?.status !== "added") return s;
  const doc = docs[s.part] ?? EMPTY_DOC;
  const first = withoutNumber(s.mark.added.split("\n")[0]);
  const there = s.action === "remove" ? !hasLine(doc, s.anchor) : hasLine(doc, first) || hasLine(doc, s.mark.added.split("\n")[0]);
  return there ? s : { ...s, mark: null };
}

function whereOf(s: Suggestion): string {
  const line = s.clause && s.clause !== "•" ? s.clause : s.section || "the text";
  if (s.action === "replace") return `Changes ${line}`;
  if (s.action === "remove") return `Removes ${line}`;
  if (s.action === "add_after") return `New, after ${line}`;
  return `New, at the end of ${s.section || "the text"}`;
}

export function PolicyAiReview({
  serviceId,
  policyId,
  kind,
  number,
  title,
  sections: given,
  saved,
  options,
  balanceCents,
  noteCount,
  problem,
}: {
  serviceId: string;
  policyId: string;
  kind: PolicyKind;
  number: string;
  title: string;
  sections: { s: string | null; t: string; d: RichDoc | null }[];
  /** The last review, if there is one. */
  saved: AiReview | null;
  options: AiOption[];
  balanceCents: number | null;
  noteCount: number;
  /** Why it can't be run now. */
  problem: string | null;
}) {
  const router = useRouter();
  // The boxes of when the screen opened: saving redraws the page, and the editors keep their own text.
  const [sections] = useState(given);
  // This is what to send.
  const docs = useRef(sections.map((s) => s.d ?? EMPTY_DOC));
  const editors = useRef<(Editor | null)[]>([]);
  const dirty = useRef(false);
  /** What each section was before adding a suggestion, to be able to undo it. */
  const [undoable, setUndoable] = useState<Record<string, { before: object; after: string }>>({});
  const [review, setReview] = useState(() =>
    saved ? { ...saved, suggestions: saved.suggestions.map((s) => stillThere(s, sections.map((x) => x.d ?? EMPTY_DOC))) } : null,
  );
  const [asking, setAsking] = useState(!saved);
  const [ask, setAsk] = useState("");
  const [withNotes, setWithNotes] = useState(true);
  const [open, setOpen] = useState<{ id: string; text: string } | null>(null);
  const [cardError, setCardError] = useState<{ id: string; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [runError, setRunError] = useState<string | null>(null);
  const [running, startRun] = useTransition();
  const [closing, startClose] = useTransition();

  // One function per box, the same on every draw, so the editor is handed over once.
  const keep = useMemo(() => sections.map((_, i) => (editor: Editor) => void (editors.current[i] = editor)), [sections]);

  const save = useCallback(async () => {
    if (!dirty.current) return true;
    const parts: Part[] = sections.map((s, i) => ({ s: s.s, t: s.t, d: docs.current[i] }));
    const result = await saveDraft({ serviceId, policyId, kind, number, title, parts });
    if ("error" in result) {
      setError(result.error);
      setRunError(result.error);
      return false;
    }
    dirty.current = false;
    return true;
  }, [sections, serviceId, policyId, kind, number, title]);

  const run = (depth: AiDepth) =>
    startRun(async () => {
      setRunError(null);
      setError(null);
      // The AI reads what is saved, so what was typed is saved first.
      if (!(await save())) return;
      const result = await runAiReview({ policyId, depth, ask, withNotes });
      if ("error" in result) return setRunError(result.error);
      setUndoable({});
      setOpen(null);
      setReview(result.review);
      setError(result.warning ?? null);
      setAsking(false);
      router.refresh();
    });

  const change = (id: string, mark: Suggestion["mark"]) => {
    setCardError(null);
    setReview((r) => r && { ...r, suggestions: r.suggestions.map((s) => (s.id === id ? { ...s, mark } : s)) });
  };

  /** The line a suggestion is about, as it says now if another suggestion already changed it. */
  function anchorOf(s: Suggestion) {
    const other = review?.suggestions.find(
      (o) => o.id !== s.id && o.part === s.part && o.action === "replace" && o.anchor === s.anchor && o.mark?.status === "added",
    );
    return other?.mark?.status === "added" ? withoutNumber(other.mark.added.split("\n")[0]) : s.anchor;
  }

  /** Shows in the policy the line a suggestion is about. */
  function look(s: Suggestion) {
    const editor = editors.current[s.part];
    const anchor = anchorOf(s).trim();
    if (!editor || !anchor) return;
    let from = -1;
    let size = 0;
    editor.state.doc.descendants((node, pos) => {
      if (from < 0 && node.isTextblock && node.textContent.trim() === anchor) {
        from = pos + 1;
        size = node.content.size;
      }
      return from < 0;
    });
    if (from >= 0) editor.chain().focus().setTextSelection({ from, to: from + size }).scrollIntoView().run();
  }

  function apply(s: Suggestion, text: string) {
    const editor = editors.current[s.part];
    if (!editor) return;
    const before = editor.getJSON();
    const next = applyChange(JSON.parse(JSON.stringify(before)) as RichDoc, { action: s.action, anchor: anchorOf(s), path: s.path, text });
    if (!next) {
      return setCardError({
        id: s.id,
        message: s.action !== "remove" && !text.trim() ? "Write the text first." : "That line has changed since the review: write it by hand.",
      });
    }
    editor.commands.setContent(next);
    const after = JSON.stringify(editor.getJSON());
    setUndoable((u) => ({ ...u, [s.id]: { before, after } }));
    docs.current[s.part] = JSON.parse(JSON.stringify(editor.getJSON())) as RichDoc;
    dirty.current = true;
    setOpen(null);
    change(s.id, { status: "added", added: text.trim() });
  }

  function undo(s: Suggestion) {
    const editor = editors.current[s.part];
    const was = undoable[s.id];
    if (!editor || !was || JSON.stringify(editor.getJSON()) !== was.after) {
      return setCardError({ id: s.id, message: "That section has changed since: change it by hand in your policy." });
    }
    editor.commands.setContent(was.before);
    docs.current[s.part] = JSON.parse(JSON.stringify(was.before)) as RichDoc;
    dirty.current = true;
    change(s.id, null);
  }

  const close = () =>
    startClose(async () => {
      setError(null);
      if (!(await save())) return;
      if (review) {
        const marked = await saveAiMarks(review.id, review.suggestions);
        if (marked.error !== undefined) console.warn(marked.error);
      }
      // A full load: the editor of the draft must not be one kept from before these changes.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign(`/governance/policies/${policyId}/edit`);
    });

  const left = review?.suggestions.filter((s) => !s.mark).length ?? 0;

  return (
    <>
      <div className="mb-4 flex flex-wrap justify-end gap-2">
        <AiButton disabled={running} onClick={() => setAsking(true)}>
          {review ? "New review" : "Review"}
        </AiButton>
        <Button size="sm" disabled={closing || running} onClick={close}>
          {closing ? "Saving..." : "Save and go to the draft"}
        </Button>
      </div>
      <FormError message={error} />
      {problem && <p className="mb-3 text-sm text-nq-warn">{problem}</p>}
      <div className="mb-4 flex gap-2.5 rounded-lg bg-[#F0ECFA] px-3.5 py-2.5 text-[13px] text-[#5B3FA8]">
        <AlertTriangle className="mt-0.5 size-4 shrink-0" />
        AI suggestions can be wrong. Open the source and check it before using a suggestion. Your service is responsible for its policies.
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <div className="min-w-0">
          <p className="mb-2 flex justify-between gap-2 text-sm font-medium">
            Your policy <span className="font-normal text-nq-ink3">you can type in it</span>
          </p>
          <Panel>
            {sections.map((s, i) => (
              <div key={s.s ?? i} className="mb-4 last:mb-0">
                {s.t && <p className="mb-1.5 text-sm font-medium">{s.t}</p>}
                <RichTextEditor
                  document
                  label={s.t || title}
                  initial={s.d}
                  minHeight={kind === "opening" ? 320 : 60}
                  onEditor={keep[i]}
                  onChange={(json) => {
                    docs.current[i] = json as RichDoc;
                    dirty.current = true;
                  }}
                />
              </div>
            ))}
          </Panel>
        </div>

        <div className="min-w-0">
          <p className="mb-2 flex justify-between gap-2 text-sm font-medium">
            <span className="flex items-center gap-1.5">
              <AiMark />
              Suggestions
            </span>
            {review && <span className="font-normal text-nq-ink3">{left} to look at</span>}
          </p>
          {!review && <Panel className="text-sm text-nq-ink3">Press Review to ask the AI about this policy.</Panel>}
          {/* What it cost, where it is seen as soon as the result arrives (Irene, 09/12/2026). */}
          {review && (
            <p className="mb-2.5 text-[13px] text-nq-ink2">
              This review cost <span className="font-medium text-nq-ink">{audText(review.cents)}</span> and stays saved: opening it again is
              free.
              {review.blocked.length > 0 && ` These sources could not be read: ${review.blocked.join(", ")}.`}
            </p>
          )}
          {review?.summary && <Panel className="mb-2.5 text-sm">{review.summary}</Panel>}
          {review && !review.suggestions.length && <Panel className="text-sm">No changes suggested.</Panel>}
          {review?.suggestions.map((s) => (
            <Panel key={s.id} className="mb-2.5 text-sm">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <Pill tone={TONE[s.kind]}>{KIND_LABEL[s.kind]}</Pill>
                <button type="button" className="text-[13px] text-nq-ink3 hover:underline" onClick={() => look(s)}>
                  {whereOf(s)}
                </button>
              </div>

              {s.mark ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex items-center gap-1.5 text-[13px] text-nq-ink2">
                    {s.mark.status === "added" ? (
                      <>
                        <Check className="size-4" />
                        {s.action === "remove" ? "Removed from your policy" : "Added to your policy"}
                      </>
                    ) : (
                      "Dismissed"
                    )}
                  </span>
                  {(s.mark.status === "dismissed" || undoable[s.id]) && (
                    <Button size="sm" variant="outline" onClick={() => (s.mark?.status === "added" ? undo(s) : change(s.id, null))}>
                      {s.mark.status === "added" ? "Undo" : "Bring back"}
                    </Button>
                  )}
                </div>
              ) : (
                <>
                  {open?.id === s.id && s.action !== "remove" ? (
                    <textarea
                      className={`${textareaClass} mb-2`}
                      aria-label="Text to add"
                      value={open.text}
                      onChange={(e) => setOpen({ id: s.id, text: e.target.value })}
                    />
                  ) : (
                    <p
                      className={`mb-2 whitespace-pre-line border-l-[3px] border-[#CFC4EE] pl-2.5 ${s.action === "remove" ? "line-through" : ""}`}
                    >
                      {s.action === "remove" ? s.anchor : s.text}
                    </p>
                  )}
                </>
              )}

              <p className="mt-2 text-[13px] text-nq-ink2">
                <span className="font-medium">Why:</span> {s.why}
              </p>
              {s.source && (
                <p className="mt-1 text-[13px]">
                  <a href={s.source.url} target="_blank" rel="noopener noreferrer" className="inline-flex gap-1.5 text-nq-acc hover:underline">
                    <ExternalLink className="mt-0.5 size-3.5 shrink-0" />
                    {s.source.title}
                  </a>
                  {!s.source.read && <span className="block text-nq-warn">The AI did not open this page itself: check it.</span>}
                </p>
              )}
              {!s.source && s.kind === "law" && <p className="mt-1 text-[13px] text-nq-warn">No source given: check it before using it.</p>}

              {cardError?.id === s.id && <p className="mt-2 text-[13px] text-nq-bad">{cardError.message}</p>}
              {!s.mark && (
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {open?.id === s.id ? (
                    <>
                      <Button size="sm" onClick={() => apply(s, open.text)}>
                        {s.action === "remove" ? "Remove from my policy" : "Add to my policy"}
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => setOpen(null)}>
                        Cancel
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button
                        size="sm"
                        onClick={() => {
                          setCardError(null);
                          setOpen({ id: s.id, text: s.text });
                          look(s);
                        }}
                      >
                        Use it
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => change(s.id, { status: "dismissed" })}>
                        Dismiss
                      </Button>
                    </>
                  )}
                </div>
              )}
            </Panel>
          ))}
        </div>
      </div>

      <AiStartWindow
        open={asking}
        onClose={() => setAsking(false)}
        title="AI review"
        options={options}
        balanceCents={balanceCents}
        onRun={run}
        pending={running}
        error={runError}
        problem={problem}
      >
        <p>
          It reads this policy for a family day care in your state, checks the official sources and suggests changes. Nothing changes until
          you decide. The text of the policy is sent to the AI.
        </p>
        {noteCount > 0 && (
          <label className="flex gap-2.5">
            <input type="checkbox" className="mt-0.5" checked={withNotes} onChange={(e) => setWithNotes(e.target.checked)} />
            Take into account the {noteCount === 1 ? "note" : `${noteCount} notes`} for the next review (also sent)
          </label>
        )}
        <textarea
          className={textareaClass}
          aria-label="What to look at"
          placeholder="Anything in particular you want it to look at? (optional)"
          maxLength={1000}
          value={ask}
          onChange={(e) => setAsk(e.target.value)}
        />
      </AiStartWindow>
    </>
  );
}
