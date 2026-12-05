"use client";

import { useState } from "react";
import Link from "next/link";
import { Bug, ChevronRight, Eye, GitMerge, Lightbulb, MoreHorizontal, Pencil, Plus, Route, Split, Tags, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FormError, Notice } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
import { cn } from "@/lib/utils";
import { formatDate, type DateFormat } from "@/lib/date-format";
import { voteIdea } from "@/lib/ideas/actions";
import {
  colourOf,
  ideaCode,
  roadmapParts,
  ROADMAP_STATUSES,
  STATUS_LABEL,
  topIdeas,
  usualOrder,
  type Idea,
  type IdeaCategory,
} from "@/lib/ideas/types";
import { CategoryTag, CodeTag, StatusPill, VoteBox } from "@/components/ideas/bits";
import { IdeaWindow } from "@/components/ideas/idea-window";
import { NewIdeaWindow } from "@/components/ideas/new-idea-window";
import { ManageWindow, type ManageKind } from "@/components/ideas/manage-windows";
import { CategoriesWindow } from "@/components/ideas/categories-window";
import { RoadmapView } from "@/components/ideas/roadmap-view";

export type IdeasDates = { dateFormat: DateFormat; timeZone: string };
export type IdeasView = "ideas" | "roadmap";

const COLUMNS: ListColumn[] = [
  { key: "votes", label: "Votes", type: "number", className: "w-20" },
  { key: "idea", label: "Idea" },
  { key: "status", label: "Status" },
  { key: "category", label: "Category" },
  { key: "comments", label: "Comments", type: "number", align: "right" },
  { key: "created", label: "Created", type: "date" },
  { key: "menu", label: "", align: "right", className: "w-12" },
];

/**
 * Got a Good Idea? (Irene, 05/12/2026; docs/base-ideas.md; mockup docs/mockups/nqsphere-ideas.html). ONE screen for
 * every role: the NQSphere team (PLATFORM.IDEAS.MANAGE) only gets more controls and sees who wrote each idea.
 * Two views: Ideas (Top 4, the Roadmap strip and the list, Active | Archived) and the Roadmap in three columns.
 */
export function IdeasScreen({
  ideas,
  categories,
  isTeam,
  dates,
  initialView,
  reportHref,
}: {
  ideas: Idea[];
  categories: IdeaCategory[];
  isTeam: boolean;
  dates: IdeasDates;
  initialView: IdeasView;
  /** Report an error: the Helpdesk (null for the team, who receives them). */
  reportHref: string | null;
}) {
  const [view, setView] = useState<IdeasView>(initialView);
  const [archived, setArchived] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [writing, setWriting] = useState(false);
  const [managing, setManaging] = useState<{ kind: ManageKind; id: string } | null>(null);
  const [showCategories, setShowCategories] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const { pending, error, run } = useAction();

  const codeOf = (i: Pick<Idea, "number" | "categoryId">) => ideaCode(i, categories);
  const categoryOf = (id: string | null) => categories.find((c) => c.id === id);
  const opened = openId ? ideas.find((i) => i.id === openId) : undefined;
  const managed = managing ? ideas.find((i) => i.id === managing.id) : undefined;
  const vote = (i: Idea) => run(() => voteIdea(i.id, !i.voted));

  function go(next: IdeasView) {
    setView(next);
    const url = new URL(window.location.href);
    if (next === "roadmap") url.searchParams.set("view", "roadmap");
    else url.searchParams.delete("view");
    window.history.replaceState(null, "", url);
  }

  function manage(kind: ManageKind, id: string) {
    if (kind !== "decline") setOpenId(null);
    setManaging({ kind, id });
  }

  const active = ideas.filter((i) => i.status !== "declined");
  const declined = ideas.filter((i) => i.status === "declined");
  const shown = (archived ? declined : active).slice().sort(usualOrder);
  const top = topIdeas(ideas);
  const road = roadmapParts(ideas, false);

  const rows: ListRow[] = shown.map((i) => {
    const code = codeOf(i);
    const cat = categoryOf(i.categoryId);
    const day = formatDate(i.createdAt, "yyyy-mm-dd", dates.timeZone);
    const seen = formatDate(i.createdAt, dates.dateFormat, dates.timeZone);
    return {
      id: i.id,
      onClick: () => setOpenId(i.id),
      cells: {
        votes: { value: i.votes, show: <VoteBox idea={i} onVote={() => vote(i)} pending={pending} /> },
        idea: {
          value: i.title,
          also: `${i.details} ${code} ${i.author ?? ""}`,
          show: (
            <div className="min-w-0 max-w-[560px]">
              <div className="font-medium">{i.title}</div>
              <div className="mt-0.5 truncate text-[12.5px] text-nq-ink2">{i.details}</div>
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-nq-ink3">
                <CodeTag code={code} />
                {i.mine && <span className="text-nq-acc">Written by you</span>}
                {i.author && <span>{i.author}</span>}
              </div>
              {i.status === "declined" && (
                <div className="mt-1 whitespace-normal rounded-md bg-nq-page px-2 py-1 text-[12.5px] text-nq-ink2">
                  <span className="font-medium text-nq-ink">Reason:</span> {i.declineReason ?? "No reason given."}
                </div>
              )}
            </div>
          ),
        },
        status: { value: STATUS_LABEL[i.status], show: <StatusPill status={i.status} /> },
        category: { value: cat?.name ?? "No category", show: <CategoryTag category={cat} /> },
        comments: { value: i.comments, show: <span className="text-nq-ink2">{i.comments}</span> },
        created: { value: day, show: <span className="text-nq-ink2">{seen}</span>, also: seen, text: seen },
        menu: { show: <RowMenu idea={i} isTeam={isTeam} onOpen={() => setOpenId(i.id)} onManage={manage} /> },
      },
    };
  });

  return (
    <div>
      <Notice message={notice} onClose={() => setNotice(null)} />
      <FormError message={error} />

      <div className="mb-[18px] flex flex-wrap items-center gap-3">
        <Segmented
          value={view}
          onChange={go}
          options={[
            { value: "ideas", label: "Ideas", icon: <Lightbulb className="size-4" strokeWidth={1.75} /> },
            { value: "roadmap", label: "Roadmap", icon: <Route className="size-4" strokeWidth={1.75} /> },
          ]}
        />
        <div className="ml-auto flex gap-2">
          {isTeam ? (
            <Button variant="outline" size="sm" onClick={() => setShowCategories(true)}>
              <Tags strokeWidth={1.75} /> Categories
            </Button>
          ) : (
            reportHref && (
              <Button variant="outline" size="sm" asChild>
                <Link href={reportHref} title="Opens a new Helpdesk ticket about an error of the app">
                  <Bug strokeWidth={1.75} /> Report an error
                </Link>
              </Button>
            )
          )}
          <Button size="sm" onClick={() => setWriting(true)}>
            <Plus strokeWidth={1.75} /> New idea
          </Button>
        </div>
      </div>

      {view === "roadmap" ? (
        <RoadmapView ideas={ideas} categories={categories} isTeam={isTeam} onOpen={setOpenId} onDone={setNotice} />
      ) : (
        <>
          {!archived && top.length > 0 && (
            <section aria-label="Top 4" className="mb-3.5">
              <h2 className="mb-2 flex items-baseline gap-2 text-sm font-medium">
                Top {top.length}
                <span className="text-xs font-normal text-nq-ink3">The open ideas with most votes. They are also in the list.</span>
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {top.map((i, n) => (
                  <div
                    key={i.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setOpenId(i.id)}
                    onKeyDown={(e) => e.key === "Enter" && setOpenId(i.id)}
                    className="relative flex cursor-pointer flex-col gap-2.5 overflow-hidden rounded-xl border border-nq-line bg-white p-3 hover:border-nq-line2"
                  >
                    <span className="absolute inset-x-0 top-0 h-[3px]" style={{ background: colourOf(categoryOf(i.categoryId)) }} />
                    <div className="flex items-start gap-2.5">
                      <VoteBox idea={i} onVote={() => vote(i)} pending={pending} />
                      <div className="min-w-0">
                        <div className="text-[11px] font-medium text-nq-ink3">#{n + 1}</div>
                        <div className="line-clamp-3 text-[13.5px] font-medium leading-snug">{i.title}</div>
                      </div>
                    </div>
                    <div className="mt-auto flex flex-wrap items-center gap-1.5">
                      <CodeTag code={codeOf(i)} />
                      <StatusPill status={i.status} />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {!archived && (
            <button
              type="button"
              onClick={() => go("roadmap")}
              className="mb-[22px] flex w-full items-center gap-3.5 rounded-xl border border-l-[3px] border-nq-line border-l-[#5B3FB5] bg-white px-4 py-[11px] text-left hover:border-nq-line2 hover:border-l-[#5B3FB5]"
            >
              <Route className="size-[26px] shrink-0 text-[#5B3FB5]" strokeWidth={1.5} />
              <span className="min-w-0">
                <span className="block font-medium">Roadmap</span>
                <span className="block text-[13px] text-nq-ink2">See what we are working on and what comes next.</span>
              </span>
              <span className="ml-auto hidden gap-1.5 sm:flex">
                {ROADMAP_STATUSES.map((s) => (
                  <span key={s} className="flex items-center gap-1 text-xs text-nq-ink2">
                    <StatusPill status={s} />
                    {road[s].length}
                  </span>
                ))}
              </span>
              <ChevronRight className="size-[18px] shrink-0 text-nq-ink3" strokeWidth={1.75} />
            </button>
          )}

          <DataList
            id="ideas"
            columns={COLUMNS}
            rows={rows}
            noun={["idea", "ideas"]}
            empty={archived ? "No declined ideas." : "No ideas yet. Be the first: New idea."}
            actions={
              <Segmented
                value={archived ? "archived" : "active"}
                onChange={(v) => setArchived(v === "archived")}
                options={[
                  { value: "active", label: "Active", count: active.length },
                  { value: "archived", label: "Archived", count: declined.length },
                ]}
              />
            }
          />
        </>
      )}

      {opened && (
        <IdeaWindow
          key={opened.id}
          idea={opened}
          ideas={ideas}
          categories={categories}
          isTeam={isTeam}
          dates={dates}
          onClose={() => setOpenId(null)}
          onManage={(kind) => manage(kind, opened.id)}
          onDone={setNotice}
        />
      )}
      {writing && (
        <NewIdeaWindow
          ideas={ideas}
          categories={categories}
          codeOf={codeOf}
          onClose={() => setWriting(false)}
          onDone={(m) => {
            setWriting(false);
            setNotice(m);
          }}
        />
      )}
      {managing && managed && (
        <ManageWindow
          kind={managing.kind}
          idea={managed}
          ideas={ideas}
          categories={categories}
          isTeam={isTeam}
          onClose={() => setManaging(null)}
          onDone={(m) => {
            setManaging(null);
            setNotice(m);
          }}
        />
      )}
      {showCategories && (
        <CategoriesWindow categories={categories} ideas={ideas} onClose={() => setShowCategories(false)} onDone={setNotice} />
      )}
    </div>
  );
}

/** Two or three buttons side by side, one chosen. */
function Segmented<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; icon?: React.ReactNode; count?: number }[];
}) {
  return (
    <span className="inline-flex gap-0.5 rounded-[9px] border border-nq-line2 bg-white p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-[7px] px-3.5 py-[5px] text-[13px]",
            value === o.value ? "bg-nq-ink text-white" : "text-nq-ink2 hover:bg-nq-page",
          )}
        >
          {o.icon}
          {o.label}
          {o.count !== undefined && <span className="text-[11px] opacity-75">{o.count}</span>}
        </button>
      ))}
    </span>
  );
}

/** The ⋯ of a row: View, and what this person may do with the idea. */
function RowMenu({
  idea,
  isTeam,
  onOpen,
  onManage,
}: {
  idea: Idea;
  isTeam: boolean;
  onOpen: () => void;
  onManage: (kind: ManageKind, id: string) => void;
}) {
  return (
    <span onClick={(e) => e.stopPropagation()}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" aria-label="More" className="rounded-md p-1 text-nq-ink3 hover:bg-nq-hover hover:text-nq-ink">
            <MoreHorizontal className="size-[18px]" strokeWidth={1.75} />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={onOpen}>
            <Eye strokeWidth={1.75} /> View
          </DropdownMenuItem>
          {!isTeam && idea.canEdit && (
            <DropdownMenuItem onSelect={onOpen}>
              <Pencil strokeWidth={1.75} /> Edit
            </DropdownMenuItem>
          )}
          {isTeam && (
            <DropdownMenuItem onSelect={() => onManage("merge", idea.id)}>
              <GitMerge strokeWidth={1.75} /> Merge into another idea
            </DropdownMenuItem>
          )}
          {isTeam && idea.status !== "declined" && (
            <DropdownMenuItem onSelect={() => onManage("split", idea.id)}>
              <Split strokeWidth={1.75} /> Split into a new idea
            </DropdownMenuItem>
          )}
          {idea.canDelete && (
            <DropdownMenuItem onSelect={() => onManage("delete", idea.id)} className="text-nq-bad focus:text-nq-bad">
              <Trash2 strokeWidth={1.75} /> Delete
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </span>
  );
}
