"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/app-shell/modal";
import { Field, FormError, selectClass, textareaClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { cn } from "@/lib/utils";
import { deleteIdea, mergeIdeas, setIdeaStatus, splitIdea } from "@/lib/ideas/actions";
import {
  DETAILS_MAX,
  ideaCode,
  REASON_MAX,
  TITLE_MAX,
  type Idea,
  type IdeaCategory,
  type IdeaInput,
} from "@/lib/ideas/types";
import { CodeTag, StatusPill } from "@/components/ideas/bits";

export type ManageKind = "decline" | "merge" | "split" | "delete";

const TITLES: Record<ManageKind, string> = {
  decline: "Decline this idea",
  merge: "Merge into another idea",
  split: "Split this idea",
  delete: "Delete this idea?",
};

/**
 * The windows of what cannot be done by mistake (docs/base-ideas.md): decline (with an optional reason), merge, split
 * and delete. Each one says on screen what will happen. Merge, split and delete of any idea: the NQSphere team only.
 */
export function ManageWindow({
  kind,
  idea,
  ideas,
  categories,
  isTeam,
  onClose,
  onDone,
}: {
  kind: ManageKind;
  idea: Idea;
  ideas: Idea[];
  categories: IdeaCategory[];
  isTeam: boolean;
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const code = ideaCode(idea, categories);
  return (
    <Modal open onClose={onClose} title={TITLES[kind]} wide={kind === "split"}>
      <p className="mb-3 font-medium">
        {idea.title} <CodeTag code={code} />
      </p>
      {kind === "decline" && <Decline idea={idea} onClose={onClose} onDone={onDone} />}
      {kind === "merge" && <Merge idea={idea} ideas={ideas} categories={categories} onClose={onClose} onDone={onDone} />}
      {kind === "split" && <SplitForm idea={idea} categories={categories} onClose={onClose} onDone={onDone} />}
      {kind === "delete" && <Delete idea={idea} isTeam={isTeam} onClose={onClose} onDone={onDone} />}
    </Modal>
  );
}

type Part = { idea: Idea; onClose: () => void; onDone: (message: string) => void };

function Buttons({ pending, label, danger, onClose }: { pending: boolean; label: string; danger?: boolean; onClose: () => void }) {
  return (
    <div className="mt-4 flex justify-end gap-2">
      <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={pending}>
        Cancel
      </Button>
      <Button type="submit" size="sm" variant={danger ? "destructive" : "default"} disabled={pending}>
        {label}
      </Button>
    </div>
  );
}

function Decline({ idea, onClose, onDone }: Part) {
  const [reason, setReason] = useState(idea.declineReason ?? "");
  const { pending, error, run } = useAction();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(() => setIdeaStatus(idea.id, "declined", reason), onDone);
      }}
    >
      <Field label="Reason (optional)" htmlFor="decline-reason" hint={`${reason.length} / ${REASON_MAX}`}>
        <textarea
          id="decline-reason"
          value={reason}
          maxLength={REASON_MAX}
          rows={3}
          placeholder="Why it won't be built"
          onChange={(e) => setReason(e.target.value)}
          className={textareaClass}
        />
      </Field>
      <p className="mt-3 text-[12.5px] leading-relaxed text-nq-warn">
        The idea moves to Archived and the reason is shown to everybody. Nobody can vote for it any more. You can restore
        it by changing its status.
      </p>
      <FormError message={error} />
      <Buttons pending={pending} label="Decline" onClose={onClose} />
    </form>
  );
}

function Merge({ idea, ideas, categories, onClose, onDone }: Part & { ideas: Idea[]; categories: IdeaCategory[] }) {
  const [q, setQ] = useState("");
  const [target, setTarget] = useState<string | null>(null);
  const { pending, error, run } = useAction();
  const text = q.trim().toLowerCase();
  const candidates = ideas
    .filter((i) => i.id !== idea.id && i.status !== "declined")
    .filter((i) => !text || `${i.title} ${ideaCode(i, categories)}`.toLowerCase().includes(text));
  const chosen = ideas.find((i) => i.id === target);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (target) run(() => mergeIdeas(idea.id, target), onDone);
      }}
    >
      <Field label="Merge into" htmlFor="merge-search">
        <Input id="merge-search" value={q} placeholder="Search by title or code" onChange={(e) => setQ(e.target.value)} />
      </Field>
      <div className="mt-2 max-h-52 overflow-auto rounded-[9px] border border-nq-line2" role="listbox" aria-label="Ideas">
        {candidates.length === 0 && <p className="px-2.5 py-2 text-[13px] text-nq-ink3">No idea matches.</p>}
        {candidates.map((i) => (
          <button
            key={i.id}
            type="button"
            role="option"
            aria-selected={target === i.id}
            onClick={() => setTarget(i.id)}
            className={cn(
              "flex w-full items-center gap-2 border-t border-nq-line px-2.5 py-2 text-left text-[13px] first:border-t-0 hover:bg-nq-page",
              target === i.id && "bg-nq-accbg hover:bg-nq-accbg",
            )}
          >
            <CodeTag code={ideaCode(i, categories)} />
            <span className="min-w-0 flex-1 truncate">{i.title}</span>
            <StatusPill status={i.status} />
          </button>
        ))}
      </div>
      <p className="mt-3 text-[12.5px] leading-relaxed text-nq-bad">
        The votes and comments of this idea move to {chosen ? `"${chosen.title}"` : "the idea you choose"} and this idea
        disappears from the board. The idea that stays keeps the older code of the two. This cannot be undone.
      </p>
      <FormError message={error} />
      <Buttons pending={pending || !target} label="Merge" danger onClose={onClose} />
    </form>
  );
}

function SplitForm({ idea, categories, onClose, onDone }: Part & { categories: IdeaCategory[] }) {
  const [original, setOriginal] = useState<IdeaInput>({ title: idea.title, details: idea.details, categoryId: idea.categoryId });
  const [created, setCreated] = useState<IdeaInput>({ title: "", details: "", categoryId: idea.categoryId });
  const { pending, error, run } = useAction();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(() => splitIdea(idea.id, original, created), onDone);
      }}
    >
      <div className="grid gap-3 md:grid-cols-2">
        <IdeaFields
          prefix="split-this"
          heading={`This idea (${ideaCode(idea, categories)})`}
          value={original}
          onChange={setOriginal}
          categories={categories.filter((c) => !c.archived || c.id === idea.categoryId)}
        />
        <IdeaFields
          prefix="split-new"
          heading="New idea"
          value={created}
          onChange={setCreated}
          categories={categories.filter((c) => !c.archived)}
          isNew
        />
      </div>
      <p className="mt-3 text-[12.5px] leading-relaxed text-nq-warn">
        This idea keeps its votes and comments. The new one starts as Received, with no votes and no comments. Both show
        the split in their History, for everybody.
      </p>
      <FormError message={error} />
      <Buttons pending={pending} label="Split" onClose={onClose} />
    </form>
  );
}

function IdeaFields({
  prefix,
  heading,
  value,
  onChange,
  categories,
  isNew,
}: {
  prefix: string;
  heading: string;
  value: IdeaInput;
  onChange: (v: IdeaInput) => void;
  categories: IdeaCategory[];
  isNew?: boolean;
}) {
  return (
    <div className={cn("space-y-3 rounded-[10px] border border-nq-line p-3.5", isNew && "border-l-[3px] border-l-[#E74B8C]")}>
      <h5 className="text-[13px] font-medium">{heading}</h5>
      <Field label="Title *" htmlFor={`${prefix}-title`}>
        <Input
          id={`${prefix}-title`}
          value={value.title}
          maxLength={TITLE_MAX}
          onChange={(e) => onChange({ ...value, title: e.target.value })}
        />
      </Field>
      <Field label="Details *" htmlFor={`${prefix}-details`}>
        <textarea
          id={`${prefix}-details`}
          value={value.details}
          maxLength={DETAILS_MAX}
          rows={4}
          onChange={(e) => onChange({ ...value, details: e.target.value })}
          className={textareaClass}
        />
      </Field>
      <Field label="Category" htmlFor={`${prefix}-category`}>
        <select
          id={`${prefix}-category`}
          className={selectClass}
          value={value.categoryId ?? ""}
          onChange={(e) => onChange({ ...value, categoryId: e.target.value || null })}
        >
          <option value="">No category</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
              {c.archived ? " (archived)" : ""}
            </option>
          ))}
        </select>
      </Field>
    </div>
  );
}

function Delete({ idea, isTeam, onClose, onDone }: Part & { isTeam: boolean }) {
  const { pending, error, run } = useAction();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(() => deleteIdea(idea.id), onDone);
      }}
    >
      <p className="text-[12.5px] leading-relaxed text-nq-bad">
        {isTeam
          ? `This idea, its ${idea.votes} ${idea.votes === 1 ? "vote" : "votes"}, its ${idea.comments} ${idea.comments === 1 ? "comment" : "comments"} and any idea merged into it will be deleted for everybody. This cannot be undone.`
          : "This idea will be deleted. This cannot be undone."}
      </p>
      <FormError message={error} />
      <Buttons pending={pending} label="Delete" danger onClose={onClose} />
    </form>
  );
}
