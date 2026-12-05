"use client";

import { ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { colourOf, isOpen, STATUS_LABEL, type Idea, type IdeaCategory, type IdeaStatus } from "@/lib/ideas/types";

// Small pieces of Got a Good Idea? (docs/base-ideas.md, mockup docs/mockups/nqsphere-ideas.html). Each status has its
// own colour and always its name (Planned and In Progress were both orange in riskcare: Irene, 05/12/2026).

const STATUS_TONE: Record<IdeaStatus, string> = {
  received: "bg-[#E4EEF0] text-[#3D5A63]",
  brainstorm: "bg-nq-accbg text-nq-acc",
  planned: "bg-nq-warnbg text-nq-warn",
  in_progress: "bg-[#EEE9FB] text-[#5B3FB5]",
  live: "bg-nq-okbg text-nq-ok",
  declined: "bg-[#EFEFEC] text-nq-ink3",
};

export function StatusPill({ status }: { status: IdeaStatus }) {
  return (
    <span className={cn("inline-block whitespace-nowrap rounded-md px-[7px] py-0.5 text-xs", STATUS_TONE[status])}>
      {STATUS_LABEL[status]}
    </span>
  );
}

/** FO-00012, in a monospace box so codes line up. */
export function CodeTag({ code }: { code: string }) {
  return (
    <span className="whitespace-nowrap rounded-[5px] border border-nq-line bg-[#F3F3F0] px-[5px] py-px font-mono text-[11.5px] text-nq-ink2">
      {code}
    </span>
  );
}

/** The category with its colour dot; a dash without one. */
export function CategoryTag({ category }: { category: IdeaCategory | undefined }) {
  if (!category) return <span className="text-nq-ink3">—</span>;
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[12.5px] text-nq-ink2">
      <span className="size-[9px] shrink-0 rounded-full" style={{ background: colourOf(category) }} />
      {category.name}
      {category.archived && <span className="text-nq-ink3">(archived)</span>}
    </span>
  );
}

/**
 * The votes and, while the idea is open, the button that adds or takes back the vote of the person. Live and Declined
 * show the number only. Clicking it never opens the idea under it.
 */
export function VoteBox({
  idea,
  onVote,
  pending,
  big,
}: {
  idea: Pick<Idea, "votes" | "voted" | "status">;
  onVote: () => void;
  pending?: boolean;
  big?: boolean;
}) {
  const base = cn(
    "flex shrink-0 flex-col items-center justify-center rounded-[9px] border bg-white font-medium leading-tight",
    big ? "w-14 py-1.5 text-[15px]" : "w-[46px] py-1 text-[13px]",
  );
  if (!isOpen(idea.status)) {
    return (
      <span
        className={cn(base, "border-dashed border-nq-line2 text-nq-ink3")}
        title={`${idea.votes} ${idea.votes === 1 ? "vote" : "votes"} · closed to votes`}
        onClick={(e) => e.stopPropagation()}
      >
        <ChevronUp className="size-4" strokeWidth={1.75} />
        {idea.votes}
      </span>
    );
  }
  const label = idea.voted ? "Remove your vote" : "Vote for this idea";
  return (
    <button
      type="button"
      aria-pressed={idea.voted}
      aria-label={label}
      title={label}
      disabled={pending}
      onClick={(e) => {
        e.stopPropagation();
        onVote();
      }}
      className={cn(
        base,
        "disabled:opacity-60",
        idea.voted ? "border-nq-acc bg-nq-accbg text-nq-acc" : "border-nq-line2 text-nq-ink hover:bg-nq-page",
      )}
    >
      <ChevronUp className="size-4" strokeWidth={1.75} />
      {idea.votes}
    </button>
  );
}

/** A small round icon button (window tools, Roadmap arrows). */
export function IconButton({
  label,
  onClick,
  disabled,
  active,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  active?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={cn(
        "rounded-md p-1 text-nq-ink3 hover:bg-nq-hover hover:text-nq-ink disabled:pointer-events-none disabled:opacity-30",
        active && "text-nq-acc",
        danger && "hover:text-nq-bad",
      )}
    >
      {children}
    </button>
  );
}
