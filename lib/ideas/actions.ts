"use server";

import { refresh } from "next/cache";
import { AUTH } from "@/lib/auth/codes";
import { getCurrentUser, hasAuth, type CurrentUser } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { IDEAS_NOT_READY, isMissing } from "@/lib/ideas/read";
import {
  CATEGORY_NAME_MAX,
  COMMENT_MAX,
  DETAILS_MAX,
  IDEA_STATUSES,
  REASON_MAX,
  RESPONSE_MAX,
  TITLE_MAX,
  type CategoryInput,
  type IdeaComment,
  type IdeaDetail,
  type IdeaEvent,
  type IdeaInput,
  type IdeaStatus,
} from "@/lib/ideas/types";

// Changing Got a Good Idea? (docs/base-ideas.md). Every change goes through a function of the SQL (idea_*), which takes
// the person from the session and checks every rule again: these checks only give a clear message first.
//   - Everybody with COMMUNICATION.IDEAS writes, votes and comments; the author edits or deletes her idea only while it
//     is Received or Brainstorm and nobody else has voted or commented.
//   - The NQSphere team (PLATFORM.IDEAS.MANAGE): status, category, response, Roadmap, merge, split, delete, categories.
// Votes are never logged anywhere: who voted is exactly what the board hides.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Who = { me: CurrentUser; team: boolean };

async function who(): Promise<Who | null> {
  const me = await getCurrentUser();
  if (!me?.profile) return null;
  const team = hasAuth(me, AUTH.PLATFORM_IDEAS_MANAGE);
  if (!team && !hasAuth(me, AUTH.COMMUNICATION_IDEAS)) return null;
  return { me, team };
}

/** A message of the database (raise exception) as it is; the rest in plain words. */
function dbProblem(error: { code?: string; message: string }, what: string): ActionResult {
  if (isMissing(error.code)) return fail(IDEAS_NOT_READY);
  if (error.code === "P0001") return fail(error.message);
  if (error.code === "42501") return fail("You can't change this.");
  if (error.code === "23505") return fail("There is already a category with that code or name.");
  if (error.code === "23503") return fail("This category has ideas: archive it instead.");
  return fail(`Could not ${what}: ${error.message}`);
}

function cleanIdea(input: IdeaInput): { value: IdeaInput } | { error: string } {
  const title = String(input?.title ?? "").trim();
  const details = String(input?.details ?? "").trim();
  if (!title) return { error: "Write a title." };
  if (title.length > TITLE_MAX) return { error: `The title can have at most ${TITLE_MAX} characters.` };
  if (!details) return { error: "Write the details." };
  if (details.length > DETAILS_MAX) return { error: `The details can have at most ${DETAILS_MAX} characters.` };
  const categoryId = input?.categoryId && UUID.test(input.categoryId) ? input.categoryId : null;
  return { value: { title, details, categoryId } };
}

async function call(fn: string, args: Record<string, unknown>, what: string, message: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc(fn, args);
  if (error) return dbProblem(error, what);
  refresh();
  return ok(message);
}

// ---------------------------------------------------------------- reading one idea (the window)

export type DetailResult = { detail: IdeaDetail; error?: undefined } | { detail?: undefined; error: string };

/** The response, the comments, the History and (team) the votes by role of one idea. */
export async function loadIdeaDetail(ideaId: string): Promise<DetailResult> {
  if (!(await who())) return { error: "Got a Good Idea? is not available for your account." };
  if (!UUID.test(ideaId)) return { error: "Idea not found." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("idea_detail", { p_idea: ideaId });
  if (error) return { error: isMissing(error.code) ? IDEAS_NOT_READY : error.code === "P0001" ? error.message : `Could not read the idea: ${error.message}` };
  const d = (data ?? {}) as Record<string, unknown>;
  return {
    detail: {
      response: typeof d.response === "string" ? d.response : null,
      responseAt: typeof d.responseAt === "string" ? d.responseAt : null,
      comments: (Array.isArray(d.comments) ? d.comments : []) as IdeaComment[],
      events: (Array.isArray(d.events) ? d.events : []).map((e) => ({ ...e, details: e.details ?? {} })) as IdeaEvent[],
      votesByRole: Array.isArray(d.votesByRole) ? (d.votesByRole as { role: string; votes: number }[]) : null,
    },
  };
}

// ---------------------------------------------------------------- everybody

export async function createIdea(input: IdeaInput): Promise<ActionResult> {
  if (!(await who())) return fail("You can't write ideas.");
  const c = cleanIdea(input);
  if ("error" in c) return fail(c.error);
  return call(
    "idea_create",
    { p_title: c.value.title, p_details: c.value.details, p_category: c.value.categoryId },
    "send the idea",
    "Thank you! Your idea is on the board.",
  );
}

export async function editIdea(ideaId: string, input: IdeaInput): Promise<ActionResult> {
  if (!(await who()) || !UUID.test(ideaId)) return fail("You can't edit this idea.");
  const c = cleanIdea(input);
  if ("error" in c) return fail(c.error);
  return call(
    "idea_edit",
    { p_idea: ideaId, p_title: c.value.title, p_details: c.value.details, p_category: c.value.categoryId },
    "save the idea",
    "Idea saved.",
  );
}

export async function deleteIdea(ideaId: string): Promise<ActionResult> {
  if (!(await who()) || !UUID.test(ideaId)) return fail("You can't delete this idea.");
  return call("idea_delete", { p_idea: ideaId }, "delete the idea", "Idea deleted.");
}

export async function voteIdea(ideaId: string, vote: boolean): Promise<ActionResult> {
  if (!(await who()) || !UUID.test(ideaId)) return fail("You can't vote.");
  return call("idea_vote", { p_idea: ideaId, p_vote: vote }, "save your vote", vote ? "Vote added." : "Vote removed.");
}

export async function commentIdea(ideaId: string, body: string): Promise<ActionResult> {
  if (!(await who()) || !UUID.test(ideaId)) return fail("You can't comment.");
  const text = String(body ?? "").trim();
  if (!text) return fail("Write a comment.");
  if (text.length > COMMENT_MAX) return fail(`The comment can have at most ${COMMENT_MAX} characters.`);
  return call("idea_comment", { p_idea: ideaId, p_body: text }, "send the comment", "Comment sent.");
}

// ---------------------------------------------------------------- the NQSphere team

async function team(): Promise<boolean> {
  return Boolean((await who())?.team);
}

const NOT_TEAM = fail("Only the NQSphere team can do this.");

export async function setIdeaStatus(ideaId: string, status: IdeaStatus, reason?: string): Promise<ActionResult> {
  if (!(await team()) || !UUID.test(ideaId)) return NOT_TEAM;
  if (!IDEA_STATUSES.includes(status)) return fail("Choose a status.");
  const why = String(reason ?? "").trim();
  if (why.length > REASON_MAX) return fail(`The reason can have at most ${REASON_MAX} characters.`);
  return call(
    "idea_set_status",
    { p_idea: ideaId, p_status: status, p_reason: status === "declined" && why ? why : null },
    "change the status",
    status === "declined" ? "Idea declined." : "Status changed.",
  );
}

export async function setIdeaCategory(ideaId: string, categoryId: string | null): Promise<ActionResult> {
  if (!(await team()) || !UUID.test(ideaId)) return NOT_TEAM;
  const cat = categoryId && UUID.test(categoryId) ? categoryId : null;
  return call("idea_set_category", { p_idea: ideaId, p_category: cat }, "change the category", "Category changed.");
}

export async function setIdeaResponse(ideaId: string, text: string): Promise<ActionResult> {
  if (!(await team()) || !UUID.test(ideaId)) return NOT_TEAM;
  const value = String(text ?? "").trim();
  if (value.length > RESPONSE_MAX) return fail(`The response can have at most ${RESPONSE_MAX} characters.`);
  return call(
    "idea_set_response",
    { p_idea: ideaId, p_text: value || null },
    "save the response",
    value ? "Response saved." : "Response removed.",
  );
}

export async function setRoadmapVisible(ideaId: string, visible: boolean): Promise<ActionResult> {
  if (!(await team()) || !UUID.test(ideaId)) return NOT_TEAM;
  return call(
    "idea_set_roadmap_visible",
    { p_idea: ideaId, p_visible: visible },
    "change the Roadmap",
    visible ? "Shown on the Roadmap." : "Hidden from the Roadmap.",
  );
}

/** The new order of ONE part of the Roadmap (all its ideas, hidden ones included). */
export async function setRoadmapOrder(ideaIds: string[]): Promise<ActionResult> {
  if (!(await team())) return NOT_TEAM;
  if (!Array.isArray(ideaIds) || ideaIds.length === 0 || !ideaIds.every((id) => UUID.test(id))) return fail("Nothing to order.");
  return call("idea_set_roadmap_order", { p_ids: ideaIds }, "change the order", "Order saved.");
}

export async function mergeIdeas(sourceId: string, targetId: string): Promise<ActionResult> {
  if (!(await team()) || !UUID.test(sourceId)) return NOT_TEAM;
  if (!UUID.test(targetId) || sourceId === targetId) return fail("Choose the idea to merge into.");
  return call("idea_merge", { p_source: sourceId, p_target: targetId }, "merge the ideas", "Ideas merged.");
}

export async function splitIdea(ideaId: string, original: IdeaInput, created: IdeaInput): Promise<ActionResult> {
  if (!(await team()) || !UUID.test(ideaId)) return NOT_TEAM;
  const a = cleanIdea(original);
  if ("error" in a) return fail(`This idea: ${a.error}`);
  const b = cleanIdea(created);
  if ("error" in b) return fail(`New idea: ${b.error}`);
  return call(
    "idea_split",
    {
      p_idea: ideaId,
      p_title: a.value.title,
      p_details: a.value.details,
      p_category: a.value.categoryId,
      p_new_title: b.value.title,
      p_new_details: b.value.details,
      p_new_category: b.value.categoryId,
    },
    "split the idea",
    "Idea split.",
  );
}

// ---------------------------------------------------------------- categories (the team; RLS checks it too)

function cleanCategory(input: CategoryInput): { value: CategoryInput } | { error: string } {
  const code = String(input?.code ?? "").trim().toUpperCase();
  const name = String(input?.name ?? "").trim();
  const colour = String(input?.colour ?? "").trim().toLowerCase();
  if (!/^[A-Z]{2}$/.test(code)) return { error: "The code must be two letters (A to Z)." };
  if (!name) return { error: "Write a name." };
  if (name.length > CATEGORY_NAME_MAX) return { error: `The name can have at most ${CATEGORY_NAME_MAX} characters.` };
  if (!/^#[0-9a-f]{6}$/.test(colour)) return { error: "Choose a colour." };
  return { value: { code, name, colour } };
}

/** Add a category (id null, it goes last) or change one. */
export async function saveCategory(id: string | null, input: CategoryInput): Promise<ActionResult> {
  if (!(await team())) return NOT_TEAM;
  const c = cleanCategory(input);
  if ("error" in c) return fail(c.error);
  const supabase = await createClient();
  if (id) {
    if (!UUID.test(id)) return fail("Category not found.");
    const { error } = await supabase.from("idea_categories").update(c.value).eq("id", id);
    if (error) return dbProblem(error, "save the category");
  } else {
    const last = await supabase.from("idea_categories").select("sort_order").order("sort_order", { ascending: false }).limit(1);
    if (last.error) return dbProblem(last.error, "add the category");
    const sort_order = (last.data[0]?.sort_order ?? 0) + 10;
    const { error } = await supabase.from("idea_categories").insert({ ...c.value, sort_order });
    if (error) return dbProblem(error, "add the category");
  }
  refresh();
  return ok(id ? "Category saved." : "Category added.");
}

export async function setCategoryArchived(id: string, archived: boolean): Promise<ActionResult> {
  if (!(await team()) || !UUID.test(id)) return NOT_TEAM;
  const supabase = await createClient();
  const { error } = await supabase
    .from("idea_categories")
    .update({ archived_at: archived ? new Date().toISOString() : null })
    .eq("id", id);
  if (error) return dbProblem(error, "change the category");
  refresh();
  return ok(archived ? "Category archived: nobody can choose it for a new idea." : "Category restored.");
}

/** Only a category no idea uses (the database refuses the rest). */
export async function deleteCategory(id: string): Promise<ActionResult> {
  if (!(await team()) || !UUID.test(id)) return NOT_TEAM;
  const supabase = await createClient();
  const { error } = await supabase.from("idea_categories").delete().eq("id", id);
  if (error) return dbProblem(error, "delete the category");
  refresh();
  return ok("Category deleted.");
}

/** Saves the order of the active categories: the ids in their new order. */
export async function orderCategories(ids: string[]): Promise<ActionResult> {
  if (!(await team())) return NOT_TEAM;
  if (!Array.isArray(ids) || !ids.every((id) => UUID.test(id))) return fail("Nothing to order.");
  const supabase = await createClient();
  for (const [i, id] of ids.entries()) {
    const { error } = await supabase.from("idea_categories").update({ sort_order: (i + 1) * 10 }).eq("id", id);
    if (error) return dbProblem(error, "change the order");
  }
  refresh();
  return ok("Order saved.");
}
