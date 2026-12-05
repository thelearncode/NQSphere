import "server-only";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth, type CurrentUser } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { signPaths } from "@/lib/files/sign";
import { cleanDoc } from "@/lib/rich-text/doc";
import {
  noticeboardFolder,
  PAGE_SIZE,
  type CommentView,
  type Confirm,
  type FeedFilter,
  type PersonOption,
  type PostFile,
  type PostStatus,
  type PostView,
  type Writer,
} from "@/lib/noticeboard/types";

// Reading the Noticeboard (docs/base-updates.md). Everything with the person's session: the database decides what she
// may read (public.noticeboard_can_read and the other functions of the SQL of 05/12/2026). Files and pictures are
// reached only through signed links, made here after the update was read.

type PostRow = {
  id: string;
  service_id: string;
  author_id: string | null;
  author_name: string;
  as_service: boolean;
  title: string;
  body: unknown;
  files: unknown;
  audience_label: string;
  confirm: Confirm | null;
  confirm_by: string | null;
  pinned_until: string | null;
  reactions_on: boolean;
  status: PostStatus;
  approval_request_id: string | null;
  decided_by_name: string | null;
  decision_comment: string | null;
  published_at: string | null;
  edited_at: string | null;
};

const POST_COLUMNS =
  "id, service_id, author_id, author_name, as_service, title, body, files, audience_label, confirm, confirm_by, pinned_until, reactions_on, status, approval_request_id, decided_by_name, decision_comment, published_at, edited_at";

export function canWrite(user: CurrentUser | null): boolean {
  return hasAuth(user, AUTH.COMMUNICATION_NOTICEBOARD_POST) || hasAuth(user, AUTH.COMMUNICATION_NOTICEBOARD_POST_DIRECT);
}

function filesOf(raw: unknown, folder: string): PostFile[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (f): f is PostFile =>
      typeof f === "object" && f !== null && typeof (f as PostFile).path === "string" && (f as PostFile).path.startsWith(folder),
  );
}

/** Signed links (1 hour) for paths of the Noticeboard folder of the service; anything else is left out. */
function signLinks(serviceId: string, paths: string[]): Promise<Record<string, string>> {
  return signPaths(noticeboardFolder(serviceId), paths);
}

/** A signed link for one file of the Noticeboard just uploaded (to show it in the window of writing). */
export async function signOne(serviceId: string, path: string): Promise<string | null> {
  return (await signLinks(serviceId, [path]))[path] ?? null;
}

type SocialRow = { post_id: string; likes: number; liked: boolean; comments: number; seen_at: string | null; confirmed_at: string | null };
type CommentRow = {
  comment_id: string;
  post_id: string;
  parent_id: string | null;
  author_id: string | null;
  author_name: string;
  body: string;
  created_at: string;
  likes: number;
  liked: boolean;
  can_delete: boolean;
};
type StatsRow = { post_id: string; reach: number; seen: number; confirmed: number };

/** Full updates, in the order of `ids`: the text, links, my likes and reads, the comments and, if mine, the numbers. */
export async function loadPosts(user: CurrentUser, ids: string[], today: string): Promise<PostView[]> {
  if (!ids.length || !user.service) return [];
  const supabase = await createClient();
  const [posts, social, comments, stats] = await Promise.all([
    supabase.from("noticeboard_posts").select(POST_COLUMNS).in("id", ids),
    supabase.rpc("noticeboard_social", { p_posts: ids }),
    supabase.rpc("noticeboard_comments_of", { p_posts: ids }),
    supabase.rpc("noticeboard_stats", { p_posts: ids }),
  ]);
  if (posts.error) throw new Error(`Could not read the updates: ${posts.error.message}`);
  if (social.error) throw new Error(`Could not read the likes: ${social.error.message}`);
  if (comments.error) throw new Error(`Could not read the comments: ${comments.error.message}`);
  if (stats.error) throw new Error(`Could not read who has seen them: ${stats.error.message}`);

  const folder = noticeboardFolder(user.service.id);
  const rows = (posts.data ?? []) as PostRow[];
  const bodies = new Map(rows.map((r) => [r.id, cleanDoc(r.body, folder)]));
  const files = new Map(rows.map((r) => [r.id, filesOf(r.files, folder)]));
  const links = await signLinks(user.service.id, [
    ...[...bodies.values()].flatMap((b) => b.images),
    ...[...files.values()].flatMap((f) => f.map((x) => x.path)),
  ]);
  const socialBy = new Map(((social.data ?? []) as SocialRow[]).map((s) => [s.post_id, s]));
  const statsBy = new Map(((stats.data ?? []) as StatsRow[]).map((s) => [s.post_id, s]));
  const commentsBy = new Map<string, CommentView[]>();
  for (const c of (comments.data ?? []) as CommentRow[]) {
    const list = commentsBy.get(c.post_id) ?? [];
    list.push({
      id: c.comment_id,
      parentId: c.parent_id,
      authorId: c.author_id,
      authorName: c.author_name,
      body: c.body,
      createdAt: c.created_at,
      likes: c.likes,
      liked: c.liked,
      canDelete: c.can_delete,
    });
    commentsBy.set(c.post_id, list);
  }
  const asService = hasAuth(user, AUTH.COMMUNICATION_NOTICEBOARD_AS_SERVICE);
  const byId = new Map(
    rows.map((r): [string, PostView] => {
      const s = socialBy.get(r.id);
      const st = statsBy.get(r.id);
      const mine = files.get(r.id) ?? [];
      const body = bodies.get(r.id)!;
      const postLinks: Record<string, string> = {};
      for (const p of [...body.images, ...mine.map((f) => f.path)]) if (links[p]) postLinks[p] = links[p];
      return [
        r.id,
        {
          id: r.id,
          title: r.title,
          body: body.doc,
          files: mine,
          links: postLinks,
          authorId: r.author_id,
          authorName: r.author_name,
          asService: r.as_service,
          audienceLabel: r.audience_label,
          confirm: r.confirm,
          confirmBy: r.confirm_by,
          pinnedUntil: r.pinned_until,
          pinned: Boolean(r.pinned_until && r.pinned_until >= today),
          reactionsOn: r.reactions_on,
          status: r.status,
          approvalRequestId: r.approval_request_id,
          decidedByName: r.decided_by_name,
          decisionComment: r.decision_comment,
          publishedAt: r.published_at,
          editedAt: r.edited_at,
          canManage: r.author_id === user.id || (r.as_service && asService),
          likes: s?.likes ?? 0,
          liked: s?.liked ?? false,
          commentCount: s?.comments ?? 0,
          seenAt: s?.seen_at ?? null,
          confirmedAt: s?.confirmed_at ?? null,
          stats: st && r.status === "published" ? { reach: st.reach, seen: st.seen, confirmed: st.confirmed } : null,
          comments: commentsBy.get(r.id) ?? [],
        },
      ];
    }),
  );
  return ids.flatMap((id) => (byId.has(id) ? [byId.get(id)!] : []));
}

export type FeedPage = { posts: PostView[]; next: string | null };

/** One page of the Board: the pinned ones (first page only), then PAGE_SIZE from the newest, older than `before`. */
export async function readFeed(
  user: CurrentUser,
  today: string,
  opts: { filter: FeedFilter; q: string; before: string | null },
): Promise<FeedPage> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("noticeboard_feed", {
    p_filter: opts.filter,
    p_q: opts.q.slice(0, 100),
    p_before: opts.before,
    p_limit: PAGE_SIZE,
  });
  if (error) throw new Error(`Could not read the Noticeboard: ${error.message}`);
  const rows = (data ?? []) as { post_id: string; pinned: boolean; published_at: string }[];
  const posts = await loadPosts(user, rows.map((r) => r.post_id), today);
  const normal = rows.filter((r) => !r.pinned);
  const next = normal.length === PAGE_SIZE ? normal[normal.length - 1].published_at : null;
  return { posts, next };
}

/**
 * May this person decide this request? Who decides an update: the coordinators of who wrote it, or who has
 * COMMUNICATION.NOTICEBOARD.APPROVE (Irene, 06/12/2026). The database already says it: the person sees the request
 * (policy approval_requests_read: approver_code or public.works_with(subject_id, true)) and did not ask it.
 */
export async function mayDecide(user: CurrentUser, requestId: string): Promise<boolean> {
  if (!hasAuth(user, AUTH.APPROVALS)) return false;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("approval_requests")
    .select("id")
    .eq("id", requestId)
    .eq("status", "waiting")
    .neq("requested_by", user.id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return !!data;
}

/** What waits for the person, for the column on the right of the Board. */
export async function readWaiting(user: CurrentUser) {
  const supabase = await createClient();
  // The requests this person sees and did not ask (the policy filters them: see mayDecide).
  const approver = hasAuth(user, AUTH.APPROVALS);
  const [confirm, approvals, mine] = await Promise.all([
    supabase.rpc("noticeboard_to_confirm"),
    approver
      ? supabase
          .from("approval_requests")
          .select("id", { count: "exact", head: true })
          .eq("kind", "noticeboard")
          .eq("status", "waiting")
          .neq("requested_by", user.id)
      : Promise.resolve({ count: 0, error: null }),
    canWrite(user)
      ? supabase
          .from("noticeboard_posts")
          .select("id, title, status")
          .eq("author_id", user.id)
          .in("status", ["draft", "changes_requested", "rejected", "waiting"])
          .order("updated_at", { ascending: false })
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (confirm.error) throw new Error(confirm.error.message);
  if (approvals.error) throw new Error(approvals.error.message);
  if (mine.error) throw new Error(mine.error.message);
  return {
    toConfirm: ((confirm.data ?? []) as { post_id: string; title: string; confirm: Confirm; confirm_by: string | null }[]).map(
      (r) => ({ id: r.post_id, title: r.title, confirm: r.confirm, confirmBy: r.confirm_by }),
    ),
    approvals: approvals.count ?? 0,
    mine: (mine.data ?? []) as { id: string; title: string; status: PostStatus }[],
  };
}

export type SentRow = {
  id: string;
  title: string;
  audienceLabel: string;
  authorName: string;
  asService: boolean;
  status: PostStatus;
  publishedAt: string | null;
  updatedAt: string;
  confirm: Confirm | null;
  stats: { reach: number; seen: number; confirmed: number } | null;
};

/** Sent: what I wrote and, if I sign as the service, everything signed by the service. */
export async function readSent(user: CurrentUser): Promise<SentRow[]> {
  const supabase = await createClient();
  let query = supabase
    .from("noticeboard_posts")
    .select("id, title, audience_label, author_name, as_service, status, published_at, updated_at, confirm")
    .order("updated_at", { ascending: false })
    .limit(1000);
  query = hasAuth(user, AUTH.COMMUNICATION_NOTICEBOARD_AS_SERVICE)
    ? query.or(`author_id.eq.${user.id},as_service.eq.true`)
    : query.eq("author_id", user.id);
  const { data, error } = await query;
  if (error) throw new Error(`Could not read what you sent: ${error.message}`);
  const rows = (data ?? []) as {
    id: string;
    title: string;
    audience_label: string;
    author_name: string;
    as_service: boolean;
    status: PostStatus;
    published_at: string | null;
    updated_at: string;
    confirm: Confirm | null;
  }[];
  const published = rows.filter((r) => r.status === "published").map((r) => r.id);
  const stats = new Map<string, StatsRow>();
  if (published.length) {
    const res = await supabase.rpc("noticeboard_stats", { p_posts: published });
    if (res.error) throw new Error(res.error.message);
    for (const s of (res.data ?? []) as StatsRow[]) stats.set(s.post_id, s);
  }
  return rows.map((r) => {
    const s = stats.get(r.id);
    return {
      id: r.id,
      title: r.title,
      audienceLabel: r.audience_label,
      authorName: r.author_name,
      asService: r.as_service,
      status: r.status,
      publishedAt: r.published_at,
      updatedAt: r.updated_at,
      confirm: r.confirm,
      stats: s ? { reach: s.reach, seen: s.seen, confirmed: s.confirmed } : null,
    };
  });
}

export type ReaderRow = { id: string; name: string; roles: string; seenAt: string | null; confirmedAt: string | null };

export async function readReaders(postId: string): Promise<ReaderRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("noticeboard_readers", { p_post: postId });
  if (error) throw new Error(`Could not read who has seen it: ${error.message}`);
  return ((data ?? []) as { user_id: string; full_name: string; roles: string; seen_at: string | null; confirmed_at: string | null }[])
    .map((r) => ({ id: r.user_id, name: r.full_name, roles: r.roles, seenAt: r.seen_at, confirmedAt: r.confirmed_at }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** The destinations of an update, as the window of writing shows them when it is changed. */
export async function readAudience(postId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("noticeboard_audience")
    .select("kind, role_code, person_id, label")
    .eq("post_id", postId);
  if (error) throw new Error(error.message);
  return (data ?? []) as { kind: string; role_code: string | null; person_id: string | null; label: string }[];
}

/** What the window of writing needs: who she is, how she may send, the roles and the people she may choose. */
export async function readWriter(user: CurrentUser): Promise<Writer | null> {
  if (!user.service || !user.profile || !canWrite(user)) return null;
  const supabase = await createClient();
  const [roles, people] = await Promise.all([
    supabase.from("roles").select("code, name").eq("scope", "service").order("sort_order"),
    supabase.rpc("noticeboard_people"),
  ]);
  if (roles.error) throw new Error(roles.error.message);
  if (people.error) throw new Error(people.error.message);
  return {
    serviceId: user.service.id,
    serviceName: user.service.name,
    myName: user.profile.fullName,
    direct: hasAuth(user, AUTH.COMMUNICATION_NOTICEBOARD_POST_DIRECT),
    asService: hasAuth(user, AUTH.COMMUNICATION_NOTICEBOARD_AS_SERVICE),
    wholeService: hasAuth(user, AUTH.SERVICE_ALL_DATA),
    roles: (roles.data ?? []) as { code: string; name: string }[],
    people: ((people.data ?? []) as { user_id: string; full_name: string; roles: string; is_parent: boolean }[]).map(
      (p): PersonOption => ({ id: p.user_id, name: p.full_name, roles: p.roles, isParent: p.is_parent }),
    ),
  };
}
