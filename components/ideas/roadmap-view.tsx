"use client";

import { ArrowDown, ArrowUp, ChevronUp, Eye, EyeOff } from "lucide-react";
import { FormError } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { cn } from "@/lib/utils";
import { setRoadmapOrder, setRoadmapVisible } from "@/lib/ideas/actions";
import {
  ideaCode,
  roadmapParts,
  ROADMAP_STATUSES,
  ROADMAP_TEXT,
  type Idea,
  type IdeaCategory,
  type RoadmapStatus,
} from "@/lib/ideas/types";
import { CategoryTag, CodeTag, IconButton, StatusPill } from "@/components/ideas/bits";

/**
 * The Roadmap (Irene, 23/10/2026 and 05/12/2026): In Progress, Planned and Brainstorm, side by side, each in the order
 * the NQSphere team gave, no dates. An idea is here because of its status. People see only the ones the team shows;
 * the team sees all of them, the hidden ones dashed, with the eye to show or hide and the arrows to order. An idea
 * arrives hidden and goes last in its new part (Irene, 05/12/2026).
 */
export function RoadmapView({
  ideas,
  categories,
  isTeam,
  onOpen,
  onDone,
}: {
  ideas: Idea[];
  categories: IdeaCategory[];
  isTeam: boolean;
  onOpen: (id: string) => void;
  onDone: (message: string) => void;
}) {
  const { pending, error, run } = useAction();
  const parts = roadmapParts(ideas, isTeam);
  const hidden = isTeam ? ROADMAP_STATUSES.reduce((n, s) => n + parts[s].filter((i) => !i.roadmapVisible).length, 0) : 0;

  function move(s: RoadmapStatus, index: number, by: -1 | 1) {
    const ids = parts[s].map((i) => i.id);
    const to = index + by;
    if (to < 0 || to >= ids.length) return;
    [ids[index], ids[to]] = [ids[to], ids[index]];
    run(() => setRoadmapOrder(ids));
  }

  return (
    <div>
      <FormError message={error} />
      {isTeam && (
        <p className="mb-3.5 rounded-[10px] bg-nq-warnbg px-3.5 py-2.5 text-[12.5px] leading-relaxed text-nq-warn">
          <span className="font-medium">Only you see this.</span> People see only the ideas with the eye open
          {hidden > 0 ? ` (${hidden} hidden now)` : ""}. An idea arrives here hidden when you set its status to In
          Progress, Planned or Brainstorm, and leaves when its status changes to another one.
        </p>
      )}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-3">
        {ROADMAP_STATUSES.map((s) => (
          <section key={s} aria-label={s} className="rounded-[14px] bg-[#EFEEEA] p-3">
            <div className="flex items-center gap-2 px-1 py-0.5 font-medium">
              <StatusPill status={s} />
              <span className="text-[12.5px] font-normal text-nq-ink3">{parts[s].length}</span>
            </div>
            <p className="min-h-[38px] px-1 pb-2.5 pt-0.5 text-[12.5px] text-nq-ink2">{ROADMAP_TEXT[s]}</p>
            {parts[s].length === 0 && <p className="px-1 pb-2.5 text-[12.5px] text-nq-ink3">Nothing here yet.</p>}
            {parts[s].map((i, n) => (
              <div
                key={i.id}
                role="button"
                tabIndex={0}
                onClick={() => onOpen(i.id)}
                onKeyDown={(e) => e.key === "Enter" && onOpen(i.id)}
                className={cn(
                  "mb-2 flex cursor-pointer items-start gap-2.5 rounded-[10px] border bg-white px-3 py-2.5 hover:border-nq-line2",
                  i.roadmapVisible ? "border-nq-line" : "border-dashed border-nq-line2 bg-[#FBFBF9]",
                )}
              >
                <div className={cn("min-w-0 flex-1", !i.roadmapVisible && "opacity-60")}>
                  <div className="text-[13px] font-medium leading-snug">{i.title}</div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-nq-ink3">
                    <CodeTag code={ideaCode(i, categories)} />
                    <CategoryTag category={categories.find((c) => c.id === i.categoryId)} />
                    <span className="inline-flex items-center">
                      <ChevronUp className="size-3.5" strokeWidth={1.75} />
                      {i.votes}
                    </span>
                    {isTeam && !i.roadmapVisible && <span>Hidden</span>}
                  </div>
                </div>
                {isTeam && (
                  <div className="flex shrink-0 flex-col gap-0.5">
                    <IconButton
                      label={i.roadmapVisible ? "Visible to users: hide it" : "Hidden: show it to users"}
                      active={i.roadmapVisible}
                      disabled={pending}
                      onClick={() => run(() => setRoadmapVisible(i.id, !i.roadmapVisible), onDone)}
                    >
                      {i.roadmapVisible ? <Eye className="size-4" strokeWidth={1.75} /> : <EyeOff className="size-4" strokeWidth={1.75} />}
                    </IconButton>
                    <IconButton label="Move up" disabled={pending || n === 0} onClick={() => move(s, n, -1)}>
                      <ArrowUp className="size-4" strokeWidth={1.75} />
                    </IconButton>
                    <IconButton label="Move down" disabled={pending || n === parts[s].length - 1} onClick={() => move(s, n, 1)}>
                      <ArrowDown className="size-4" strokeWidth={1.75} />
                    </IconButton>
                  </div>
                )}
              </div>
            ))}
          </section>
        ))}
      </div>
      <p className="mt-2.5 text-xs text-nq-ink3">
        The NQSphere team chooses the order. There are no dates for now. Click an idea to read it, vote or comment.
      </p>
    </div>
  );
}
