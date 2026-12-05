import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isIdeaStatus, type Idea, type IdeaCategory } from "@/lib/ideas/types";

// Reading Got a Good Idea? (docs/base-ideas.md). Always with the person's session. The tables of ideas, votes,
// comments and History have no policy for anybody: only the functions of the SQL read them (public.ideas_board,
// public.idea_detail), and they never give the author, the voters or the authors of comments to anybody but the
// NQSphere team (PLATFORM.IDEAS.MANAGE). The categories are readable by any person logged in.

/** The message when the SQL of Ideas has not been run yet in Supabase. */
export const IDEAS_NOT_READY = "Got a Good Idea? is not ready yet: the SQL of Ideas has to be run in Supabase.";

/** A function or table that does not exist yet. */
export const isMissing = (code: string | undefined) =>
  code === "PGRST202" || code === "PGRST205" || code === "42883" || code === "42P01";

type BoardRow = {
  id: string;
  number: number;
  title: string;
  details: string;
  status: string;
  decline_reason: string | null;
  category_id: string | null;
  created_at: string;
  votes: number;
  comments: number;
  voted: boolean;
  mine: boolean;
  others_votes: number;
  others_comments: number;
  has_merged: boolean;
  roadmap_visible: boolean;
  roadmap_order: number | null;
  author: string | null;
};

export type BoardRead = { ok: true; ideas: Idea[]; categories: IdeaCategory[] } | { ok: false; error: string };

/** Every idea that is not merged, with what this person may do with each one, and the categories. */
export async function readBoard(isTeam: boolean): Promise<BoardRead> {
  const supabase = await createClient();
  const [board, cats] = await Promise.all([
    supabase.rpc("ideas_board"),
    supabase.from("idea_categories").select("id, code, name, colour, sort_order, archived_at").order("sort_order"),
  ]);
  if (board.error || cats.error) {
    const e = board.error ?? cats.error!;
    if (isMissing(e.code)) return { ok: false, error: IDEAS_NOT_READY };
    return { ok: false, error: e.code === "P0001" ? e.message : `Could not read the ideas: ${e.message}` };
  }

  const ideas = ((board.data ?? []) as BoardRow[]).map((r): Idea => {
    const status = isIdeaStatus(r.status) ? r.status : "received";
    const early = status === "received" || status === "brainstorm";
    const untouched = r.others_votes === 0 && r.others_comments === 0;
    const canEdit = r.mine && early && untouched;
    return {
      id: r.id,
      number: r.number,
      title: r.title,
      details: r.details,
      status,
      declineReason: r.decline_reason,
      categoryId: r.category_id,
      createdAt: r.created_at,
      votes: r.votes,
      comments: r.comments,
      voted: r.voted,
      mine: r.mine,
      author: isTeam ? r.author : null,
      canEdit,
      canDelete: isTeam || (canEdit && !r.has_merged),
      lockedForAuthor: r.mine && early && !untouched,
      roadmapVisible: r.roadmap_visible,
      roadmapOrder: r.roadmap_order,
    };
  });

  const categories = (cats.data ?? []).map(
    (c): IdeaCategory => ({
      id: c.id,
      code: c.code,
      name: c.name,
      colour: c.colour,
      sortOrder: c.sort_order,
      archived: c.archived_at !== null,
    }),
  );
  // Active ones in the team's order, archived ones last.
  categories.sort((a, b) => Number(a.archived) - Number(b.archived) || a.sortOrder - b.sortOrder);
  return { ok: true, ideas, categories };
}
