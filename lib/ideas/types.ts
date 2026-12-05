// Got a Good Idea? (Communications -> Ideas; Irene, 05/12/2026; docs/base-ideas.md). The rules and types the screen
// and the server share: no server code here. The database repeats every rule (the SQL of the chat, functions idea_*):
// this file only lets the screen show a problem before the round trip and decides what each part of the screen shows.
// It works as in riskcare (Improvements): one board for the whole platform, anonymous authors, one vote per person,
// Top 4, statuses, the Roadmap chosen and ordered by the NQSphere team, its response, comments, merge, split, categories.

export const TITLE_MAX = 120;
export const DETAILS_MAX = 2000;
export const COMMENT_MAX = 2000;
export const REASON_MAX = 300;
export const RESPONSE_MAX = 2000;
export const CATEGORY_NAME_MAX = 60;
/** The name the platform team (the master admin) shows with, to everybody. */
export const TEAM_NAME = "NQSphere";
/** How many Top cards. */
export const TOP_COUNT = 4;

// "merged" never reaches the screen: the idea that absorbed it tells it in its History.
export const IDEA_STATUSES = ["received", "brainstorm", "planned", "in_progress", "live", "declined"] as const;
export type IdeaStatus = (typeof IDEA_STATUSES)[number];

export const STATUS_LABEL: Record<IdeaStatus, string> = {
  received: "Received",
  brainstorm: "Brainstorm",
  planned: "Planned",
  in_progress: "In Progress",
  live: "Live",
  declined: "Declined",
};

/** Open: people vote, and the idea can be in the Top 4. */
export const OPEN_STATUSES: IdeaStatus[] = ["received", "brainstorm", "planned", "in_progress"];
/** The parts of the Roadmap, in their order (Brainstorm at the bottom: Irene, 07/11/2026). */
export const ROADMAP_STATUSES = ["in_progress", "planned", "brainstorm"] as const;
export type RoadmapStatus = (typeof ROADMAP_STATUSES)[number];

export const ROADMAP_TEXT: Record<RoadmapStatus, string> = {
  in_progress: "We're working on it now.",
  planned: "We'll do it next.",
  brainstorm: "Ideas we're thinking about. There is no promise yet that they will be built.",
};

export const isIdeaStatus = (v: unknown): v is IdeaStatus =>
  typeof v === "string" && (IDEA_STATUSES as readonly string[]).includes(v);
export const isOpen = (s: IdeaStatus) => OPEN_STATUSES.includes(s);
export const isRoadmapStatus = (s: IdeaStatus): s is RoadmapStatus => (ROADMAP_STATUSES as readonly string[]).includes(s);

export type IdeaCategory = {
  id: string;
  /** Two letters A-Z: they start the code of its ideas (FO-00012). */
  code: string;
  name: string;
  /** #rrggbb */
  colour: string;
  archived: boolean;
  sortOrder: number;
};

export type Idea = {
  id: string;
  /** The number of the code: unique for the whole board, it never changes (a merge keeps the older one). */
  number: number;
  title: string;
  details: string;
  status: IdeaStatus;
  declineReason: string | null;
  categoryId: string | null;
  createdAt: string;
  votes: number;
  comments: number;
  /** The person who looks voted for it. */
  voted: boolean;
  /** The person who looks wrote it: the only thing anybody but the team learns about the author. */
  mine: boolean;
  /** "Service (Person)": only for the NQSphere team; null for everybody else. */
  author: string | null;
  /** The author edits it only while it is Received or Brainstorm and nobody else has voted or commented. */
  canEdit: boolean;
  /** The author on the same terms (and nothing merged into it); the team, always. */
  canDelete: boolean;
  /** Her own idea that she can no longer change because other people voted or commented. */
  lockedForAuthor: boolean;
  roadmapVisible: boolean;
  /** Its place inside its part of the Roadmap; null = none yet (after the ones that have one). */
  roadmapOrder: number | null;
};

export type IdeaComment = {
  id: string;
  body: string;
  createdAt: string;
  /** "You", "Anonymous", "NQSphere" or, for the team, "Service (Person)". */
  author: string;
  mine: boolean;
  team: boolean;
};

export type IdeaEventKind =
  | "created"
  | "edited"
  | "status_changed"
  | "merged_in"
  | "merged_into"
  | "split_into"
  | "split_from"
  | "response"
  | "category";

export type IdeaEvent = {
  id: string;
  kind: IdeaEventKind;
  details: Record<string, unknown>;
  createdAt: string;
  /** null = hidden from this person. */
  actor: string | null;
};

export type IdeaDetail = {
  response: string | null;
  responseAt: string | null;
  comments: IdeaComment[];
  /** The team gets all of it; everybody else only merges and splits (the database filters it). */
  events: IdeaEvent[];
  /** Only for the team: how many people of each role voted (a person with two roles counts in both). */
  votesByRole: { role: string; votes: number }[] | null;
};

export type CategoryInput = { code: string; name: string; colour: string };
export type IdeaInput = { title: string; details: string; categoryId: string | null };

// ---------------------------------------------------------------- what each part shows

/** FO-00012: the letters of its category now ('--' without one) and its number. */
export function ideaCode(idea: Pick<Idea, "number" | "categoryId">, categories: IdeaCategory[]): string {
  const letters = categories.find((c) => c.id === idea.categoryId)?.code ?? "--";
  return `${letters}-${String(Math.max(0, Math.trunc(idea.number))).padStart(5, "0")}`;
}

/** More votes first; the older first when they tie. */
export function byVotes(a: Idea, b: Idea): number {
  return b.votes - a.votes || a.createdAt.localeCompare(b.createdAt);
}

/** The usual order of the list (as before): open ideas first, then Live; inside, by votes. */
export function usualOrder(a: Idea, b: Idea): number {
  return (isOpen(a.status) ? 0 : 1) - (isOpen(b.status) ? 0 : 1) || byVotes(a, b);
}

/** The Top 4: the open ideas with most votes. They are ALSO in the list (Irene, 23/10/2026). */
export function topIdeas(ideas: Idea[]): Idea[] {
  return ideas.filter((i) => isOpen(i.status)).sort(byVotes).slice(0, TOP_COUNT);
}

/** The three parts of the Roadmap, each in the team's order (the ones without a place after, by votes). */
export function roadmapParts(ideas: Idea[], includeHidden: boolean): Record<RoadmapStatus, Idea[]> {
  const part = (s: RoadmapStatus) =>
    ideas
      .filter((i) => i.status === s && (includeHidden || i.roadmapVisible))
      .sort(
        (a, b) =>
          (a.roadmapOrder ?? Number.POSITIVE_INFINITY) - (b.roadmapOrder ?? Number.POSITIVE_INFINITY) || byVotes(a, b),
      );
  return { in_progress: part("in_progress"), planned: part("planned"), brainstorm: part("brainstorm") };
}

/** Ideas that look like a title being written (New idea: vote for one instead of writing it again). */
export function similarIdeas(ideas: Idea[], title: string, max = 3): Idea[] {
  const words = [...new Set(title.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3))];
  if (words.length === 0) return [];
  const need = words.length === 1 ? 1 : 2;
  return ideas
    .filter((i) => i.status !== "declined")
    .map((i) => {
      const text = `${i.title} ${i.details}`.toLowerCase();
      return { i, score: words.filter((w) => text.includes(w)).length };
    })
    .filter((x) => x.score >= need)
    .sort((a, b) => b.score - a.score || byVotes(a.i, b.i))
    .slice(0, max)
    .map((x) => x.i);
}

/** What a line of the History says. `codeOf` gives the code of the other idea of a split (null if it is gone). */
export function eventText(e: IdeaEvent, codeOf: (id: string) => string | null): string {
  const d = e.details;
  const str = (v: unknown, fallback: string) => (typeof v === "string" && v ? v : fallback);
  const num = (v: unknown) => (typeof v === "number" ? v : 0);
  const label = (v: unknown) => (isIdeaStatus(v) ? STATUS_LABEL[v] : "Merged");
  const other = typeof d.other_id === "string" ? codeOf(d.other_id) : null;
  switch (e.kind) {
    case "created":
      return "Created";
    case "edited":
      return "Edited";
    case "status_changed":
      return `Status: ${label(d.from)} to ${label(d.to)}`;
    case "merged_in": {
      const v = num(d.votes_added);
      const c = num(d.comments_moved);
      return `"${str(d.source_title, "Another idea")}" was merged in (${v} ${v === 1 ? "vote" : "votes"} and ${c} ${c === 1 ? "comment" : "comments"} added)`;
    }
    case "merged_into":
      return `Merged into "${str(d.target_title, "another idea")}"`;
    case "split_into":
      return `Split: "${str(d.new_title, "A new idea")}"${other ? ` (${other})` : ""} was created from this idea`;
    case "split_from":
      return `Split from "${str(d.source_title, "another idea")}"${other ? ` (${other})` : ""}`;
    case "response":
      return d.cleared ? `${TEAM_NAME} response removed` : `${TEAM_NAME} response written`;
    case "category":
      return "Category changed";
  }
}

/** The colour of a category, safe to paint. */
export const colourOf = (c: IdeaCategory | undefined) => (c && /^#[0-9a-f]{6}$/i.test(c.colour) ? c.colour : "#8a8984");
