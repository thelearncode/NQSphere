"use server";

import { refresh } from "next/cache";
import { AUTH } from "@/lib/auth/codes";
import { getCurrentUser, hasAuth, timeZoneOf } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { todayIn } from "@/lib/time-zones";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { withdrawApproval } from "@/lib/approvals/request";
import { MAX_FILE_BYTES } from "@/lib/files/bucket";
import { removePaths } from "@/lib/files/sign";
import { cleanDoc } from "@/lib/rich-text/doc";
import { canWrite, loadPosts, readAudience, readFeed, signOne, type FeedPage } from "@/lib/noticeboard/read";
import {
  COMMENT_MAX,
  FEED_FILTERS,
  MAX_POST_FILES,
  noticeboardFolder,
  TITLE_MAX,
  type AudienceKind,
  type AudiencePick,
  type FeedFilter,
  type PostFile,
  type PostInput,
  type PostView,
} from "@/lib/noticeboard/types";

// Changing the Noticeboard (docs/base-updates.md). The database decides (public.noticeboard_* functions, SQL of
// 05/12/2026): these checks only give a clear message first. Likes, comments and confirming answer with the update as
// it is now, so only its card changes (the pictures keep their links and do not load again).

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const KINDS: AudienceKind[] = ["everyone", "staff", "role", "person", "my_team", "my_families"];

export type PostResult = { post?: PostView | null; error?: string };

async function me() {
  const user = await getCurrentUser();
  if (!user?.service || !user.profile || !hasAuth(user, AUTH.COMMUNICATION_NOTICEBOARD)) return null;
  return user;
}

async function postNow(postId: string): Promise<PostResult> {
  const user = await me();
  if (!user) return { error: "Not allowed." };
  const [post] = await loadPosts(user, [postId], todayIn(timeZoneOf(user)));
  return { post: post ?? null };
}

function cleanAudience(list: AudiencePick[]): { kind: AudienceKind; role_code: string | null; person_id: string | null }[] {
  const seen = new Set<string>();
  const out: { kind: AudienceKind; role_code: string | null; person_id: string | null }[] = [];
  for (const a of Array.isArray(list) ? list.slice(0, 200) : []) {
    if (!KINDS.includes(a?.kind)) continue;
    const role = a.kind === "role" && typeof a.roleCode === "string" && /^[A-Z][A-Z0-9_]{0,59}$/.test(a.roleCode) ? a.roleCode : null;
    const person = a.kind === "person" && typeof a.personId === "string" && UUID.test(a.personId) ? a.personId : null;
    if (a.kind === "role" && !role) continue;
    if (a.kind === "person" && !person) continue;
    const key = `${a.kind}:${role ?? ""}:${person ?? ""}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ kind: a.kind, role_code: role, person_id: person });
  }
  return out;
}

function cleanFiles(list: PostFile[], folder: string): PostFile[] | null {
  if (!Array.isArray(list) || list.length > MAX_POST_FILES) return null;
  const out: PostFile[] = [];
  for (const f of list) {
    if (typeof f?.path !== "string" || !f.path.startsWith(folder) || f.path.includes("..")) return null;
    out.push({
      path: f.path,
      name: String(f.name ?? "file").slice(0, 200),
      size: Math.max(0, Math.min(Number(f.size) || 0, MAX_FILE_BYTES)),
      type: String(f.type ?? "").slice(0, 100),
    });
  }
  return out;
}

/** Save an update; with `send`, publish it (or send it for approval). */
export async function savePost(input: PostInput): Promise<ActionResult> {
  const user = await me();
  if (!user || !canWrite(user)) return fail("You cannot write updates.");
  const folder = noticeboardFolder(user.service!.id);
  if (input.id !== null && !UUID.test(String(input.id))) return fail("Update not found.");
  const title = String(input.title ?? "").trim();
  if (!title) return fail("Write a title.");
  if (title.length > TITLE_MAX) return fail(`The title is too long (at most ${TITLE_MAX}).`);
  const body = cleanDoc(input.body, folder);
  if (input.send && !body.text && !body.images.length && !(input.files?.length > 0)) {
    return fail("Write the update, or add a file or a photo.");
  }
  const files = cleanFiles(input.files, folder);
  if (!files) return fail(`At most ${MAX_POST_FILES} files, uploaded here.`);
  const confirm = input.confirm === "seen" || input.confirm === "understood" ? input.confirm : null;
  if (input.confirmBy && !DATE.test(input.confirmBy)) return fail("Choose the date to confirm by.");
  if (input.pinnedUntil && !DATE.test(input.pinnedUntil)) return fail("Choose the date to keep it at the top.");
  const today = todayIn(timeZoneOf(user));
  if (input.send && confirm && input.confirmBy && input.confirmBy < today) return fail("The date to confirm by has passed.");
  const audience = cleanAudience(input.audience);
  if (input.send && !audience.length) return fail("Choose who it is for.");

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("noticeboard_save", {
    p_id: input.id,
    p_post: {
      title,
      body: body.doc,
      body_text: body.text,
      files,
      as_service: Boolean(input.asService),
      confirm,
      confirm_by: confirm ? input.confirmBy || null : null,
      pinned_until: input.pinnedUntil || null,
      reactions_on: input.reactionsOn !== false,
    },
    p_audience: audience,
    p_send: Boolean(input.send),
  });
  if (error) return fail(error.message);
  refresh();
  const status = (data as { status?: string } | null)?.status;
  if (!input.send) return ok("Draft saved.");
  if (status === "waiting") return ok("Sent for approval. It shows on the Noticeboard once it is approved.");
  return ok("Published.");
}

/** Delete an update (and its files and pictures). */
export async function deletePost(postId: string): Promise<ActionResult> {
  const user = await me();
  if (!user || !UUID.test(postId)) return fail("Update not found.");
  const [post] = await loadPosts(user, [postId], todayIn(timeZoneOf(user)));
  if (!post?.canManage) return fail("Update not found.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("noticeboard_delete", { p_id: postId });
  if (error) return fail(error.message);
  const folder = noticeboardFolder(user.service!.id);
  const paths = [...cleanDoc(post.body, folder).images, ...post.files.map((f) => f.path)].filter((p) => p.startsWith(folder));
  await removePaths(folder, paths);
  refresh();
  return ok("Update deleted.");
}

/** Take back an update that waits for approval: it goes back to draft. */
export async function withdrawPost(requestId: string): Promise<ActionResult> {
  if (!UUID.test(requestId)) return fail("Request not found.");
  const result = await withdrawApproval(requestId);
  if (result.error === undefined) refresh();
  return result.error === undefined ? ok("Taken back: it is a draft again.") : result;
}

/** The updates the person has on screen are seen (no refresh: the number of News changes on the next page). */
export async function markSeen(postIds: string[]): Promise<void> {
  const ids = (Array.isArray(postIds) ? postIds : []).filter((id) => UUID.test(id)).slice(0, 100);
  if (!ids.length) return;
  const supabase = await createClient();
  await supabase.rpc("noticeboard_mark_seen", { p_posts: ids });
}

export async function confirmPost(postId: string): Promise<PostResult> {
  if (!UUID.test(postId)) return { error: "Update not found." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("noticeboard_confirm", { p_post: postId });
  if (error) return { error: error.message };
  // To do and the bell change.
  refresh();
  return postNow(postId);
}

export async function likePost(postId: string, on: boolean): Promise<PostResult> {
  if (!UUID.test(postId)) return { error: "Update not found." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("noticeboard_like", { p_post: postId, p_on: Boolean(on) });
  if (error) return { error: error.message };
  return postNow(postId);
}

export async function addComment(postId: string, parentId: string | null, text: string): Promise<PostResult> {
  if (!UUID.test(postId) || (parentId !== null && !UUID.test(parentId))) return { error: "Update not found." };
  const body = String(text ?? "").trim();
  if (!body) return { error: "Write the comment." };
  if (body.length > COMMENT_MAX) return { error: `The comment is too long (at most ${COMMENT_MAX}).` };
  const supabase = await createClient();
  const { error } = await supabase.rpc("noticeboard_comment", { p_post: postId, p_parent: parentId, p_body: body });
  if (error) return { error: error.message };
  return postNow(postId);
}

export async function deleteComment(postId: string, commentId: string): Promise<PostResult> {
  if (!UUID.test(postId) || !UUID.test(commentId)) return { error: "Comment not found." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("noticeboard_comment_delete", { p_id: commentId });
  if (error) return { error: error.message };
  return postNow(postId);
}

export async function likeComment(postId: string, commentId: string, on: boolean): Promise<PostResult> {
  if (!UUID.test(postId) || !UUID.test(commentId)) return { error: "Comment not found." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("noticeboard_comment_like", { p_comment: commentId, p_on: Boolean(on) });
  if (error) return { error: error.message };
  return postNow(postId);
}

/** The next page of the Board. */
export async function morePosts(filter: FeedFilter, q: string, before: string): Promise<FeedPage | { error: string }> {
  const user = await me();
  if (!user) return { error: "Not allowed." };
  if (!FEED_FILTERS.some((f) => f.key === filter) || Number.isNaN(Date.parse(before))) return { error: "Not found." };
  try {
    return await readFeed(user, todayIn(timeZoneOf(user)), { filter, q: String(q ?? ""), before });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not read more." };
  }
}

/** How many people the chosen groups and people reach today (without the person who writes). */
export async function reachOf(audience: AudiencePick[]): Promise<number | null> {
  const user = await me();
  if (!user || !canWrite(user)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("noticeboard_reach", { p_rows: cleanAudience(audience) });
  return error ? null : Number(data ?? 0);
}

/** A link to see a file just uploaded to the Noticeboard folder (the window of writing shows it). */
export async function linkOfUpload(path: string): Promise<string | null> {
  const user = await me();
  if (!user || !canWrite(user) || typeof path !== "string") return null;
  return signOne(user.service!.id, path);
}

/** The destinations of an update, to change it in the window of writing (only who can manage it reads them). */
export async function audienceOf(postId: string): Promise<AudiencePick[]> {
  const user = await me();
  if (!user || !UUID.test(postId)) return [];
  const rows = await readAudience(postId);
  return rows.flatMap((r): AudiencePick[] =>
    KINDS.includes(r.kind as AudienceKind)
      ? [{ kind: r.kind as AudienceKind, roleCode: r.role_code, personId: r.person_id, label: audienceName(r.kind as AudienceKind, r.label) }]
      : [],
  );
}

/** My team and My families read so for who writes; the rest as they were saved. */
function audienceName(kind: AudienceKind, label: string): string {
  if (kind === "my_team") return "My team";
  if (kind === "my_families") return "My families";
  return label;
}
