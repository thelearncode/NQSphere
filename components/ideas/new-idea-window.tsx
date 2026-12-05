"use client";

import { useState } from "react";
import { AlertCircle, EyeOff, Lightbulb } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/app-shell/modal";
import { Field, FormError, selectClass, textareaClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { createIdea, voteIdea } from "@/lib/ideas/actions";
import { DETAILS_MAX, similarIdeas, TITLE_MAX, type Idea, type IdeaCategory } from "@/lib/ideas/types";
import { CodeTag, StatusPill, VoteBox } from "@/components/ideas/bits";

/**
 * Write an idea (Irene, 05/12/2026): title and details required, category optional. While the title is written, the
 * ideas that look like it appear, to vote for one instead of writing it again. The board is shared by every service:
 * a warning asks not to write names (the anonymity protects the author, not what she writes).
 */
export function NewIdeaWindow({
  ideas,
  categories,
  codeOf,
  onClose,
  onDone,
}: {
  ideas: Idea[];
  categories: IdeaCategory[];
  codeOf: (i: Idea) => string;
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const { pending, error, run } = useAction();
  const similar = similarIdeas(ideas, title);

  return (
    <Modal open onClose={onClose} title="Help us build a better NQSphere" wide>
      <form
        className="mx-auto max-w-2xl space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          run(() => createIdea({ title, details, categoryId: categoryId || null }), onDone);
        }}
      >
        <p className="text-nq-ink2">NQSphere gets better with what you tell us. Errors don&apos;t go here: use Report an error.</p>
        <Field label="Title *" htmlFor="idea-title">
          <Input
            id="idea-title"
            value={title}
            maxLength={TITLE_MAX}
            placeholder="Short title for your idea"
            autoFocus
            onChange={(e) => setTitle(e.target.value)}
          />
        </Field>
        {similar.length > 0 && (
          <div className="rounded-[10px] border border-nq-line bg-[#FAFAF8]">
            <p className="flex items-center gap-1.5 border-b border-nq-line px-3 py-2 text-[12.5px] text-nq-ink2">
              <Lightbulb className="size-4" strokeWidth={1.75} />
              Similar ideas already exist. Vote for one instead of writing a new one?
            </p>
            {similar.map((i) => (
              <div key={i.id} className="flex items-center gap-2.5 border-t border-nq-line px-3 py-2 first-of-type:border-t-0">
                <VoteBox idea={i} pending={pending} onVote={() => run(() => voteIdea(i.id, !i.voted))} />
                <div className="min-w-0">
                  <div className="text-[13px] font-medium">{i.title}</div>
                  <div className="mt-0.5 flex items-center gap-1.5">
                    <CodeTag code={codeOf(i)} />
                    <StatusPill status={i.status} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
        <Field label="Details *" htmlFor="idea-details">
          <textarea
            id="idea-details"
            value={details}
            maxLength={DETAILS_MAX}
            rows={5}
            placeholder="Tell us more"
            onChange={(e) => setDetails(e.target.value)}
            className={textareaClass}
          />
          <p className="flex items-start gap-1.5 text-xs text-nq-warn">
            <AlertCircle className="mt-px size-3.5 shrink-0" strokeWidth={1.75} />
            Everybody in NQSphere can read this. Please don&apos;t write names of children, families or staff.
          </p>
        </Field>
        <Field label="Category" htmlFor="idea-category">
          <select id="idea-category" className={selectClass} value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            <option value="">No category</option>
            {categories
              .filter((c) => !c.archived)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
          </select>
        </Field>
        <FormError message={error} />
        <div className="flex items-center justify-end gap-2 border-t border-nq-line pt-3">
          <span className="mr-auto flex items-center gap-1.5 text-xs text-nq-ink3">
            <EyeOff className="size-3.5" strokeWidth={1.75} />
            Only the NQSphere team sees who wrote it.
          </span>
          <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button type="submit" size="sm" disabled={pending}>
            Send idea
          </Button>
        </div>
      </form>
    </Modal>
  );
}
