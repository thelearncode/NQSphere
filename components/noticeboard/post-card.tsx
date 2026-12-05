"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, CircleAlert, FileText, MessageCircle, MoreHorizontal, Pencil, Pin, ThumbsUp, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDate, formatDateTime, type DateFormat } from "@/lib/date-format";
import { initials, timeAgo } from "@/lib/time-ago";
import { Button } from "@/components/ui/button";
import { Pill } from "@/components/app-shell/page-parts";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { RichTextView } from "@/components/rich-text/rich-text-view";
import { CommentThread } from "@/components/comments/comment-thread";
import { addComment, confirmPost, deleteComment, deletePost, likeComment, likePost, type PostResult } from "@/lib/noticeboard/actions";
import { CONFIRM_TEXT, STATUS_TEXT, type PostView } from "@/lib/noticeboard/types";

// One update, as everybody sees it (docs/base-updates.md, "La pantalla: Board"): who sends it and to whom, the text,
// the files and photos, the band to confirm, and Like and Comment like Facebook. Who wrote it (or signs as the service)
// also sees "Seen by N of M · Confirmed by N of M", which opens the list of readers.

export type CardDates = { dateFormat: DateFormat; timeZone: string; today: string };

function Photos({ files, links }: { files: PostView["files"]; links: Record<string, string> }) {
  const photos = files.filter((f) => f.type.startsWith("image/") && links[f.path]);
  if (!photos.length) return null;
  const big = photos.length === 1;
  return (
    <div className={cn("mt-3 grid gap-1.5", big ? "grid-cols-1" : photos.length === 2 ? "grid-cols-2" : "grid-cols-3")}>
      {photos.map((f) => (
        <a key={f.path} href={links[f.path]} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-lg bg-nq-page">
          {/* eslint-disable-next-line @next/next/no-img-element -- a signed link of the private bucket */}
          <img src={links[f.path]} alt={f.name} className={cn("w-full object-cover", big ? "max-h-[420px]" : "h-40")} />
        </a>
      ))}
    </div>
  );
}

function Documents({ files, links }: { files: PostView["files"]; links: Record<string, string> }) {
  const docs = files.filter((f) => !f.type.startsWith("image/"));
  if (!docs.length) return null;
  return (
    <div className="mt-3 space-y-1.5">
      {docs.map((f) => (
        <a
          key={f.path}
          href={links[f.path]}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2.5 rounded-lg border border-nq-line px-3 py-2 text-[13px] hover:bg-nq-page"
        >
          <FileText className="size-[18px] shrink-0 text-nq-bad" strokeWidth={1.75} />
          <span className="truncate">{f.name}</span>
          <span className="ml-auto shrink-0 text-xs text-nq-ink3">{Math.max(1, Math.round(f.size / 1024))} KB</span>
        </a>
      ))}
    </div>
  );
}

export function PostCard({
  post,
  dates,
  serviceName,
  myName,
  onChange,
  onEdit,
  onDeleted,
  linkTitle = true,
}: {
  post: PostView;
  dates: CardDates;
  serviceName: string;
  myName: string;
  /** The update as it is now, after a like, a comment or confirming. */
  onChange: (post: PostView) => void;
  /** Opens the window of writing with this update (only who can manage it). */
  onEdit?: (post: PostView) => void;
  onDeleted?: () => void;
  /** The title opens the update on its own page. */
  linkTitle?: boolean;
}) {
  const [writing, setWriting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const published = post.status === "published";
  const canReact = published && post.reactionsOn;
  const from = post.asService ? serviceName : post.authorName;
  const isNew = published && !post.seenAt && !post.canManage;

  async function apply(fn: () => Promise<PostResult>): Promise<string | null> {
    const r = await fn();
    if (r.error) return r.error;
    if (r.post) onChange(r.post);
    return null;
  }
  async function act(fn: () => Promise<PostResult>) {
    if (busy) return;
    setBusy(true);
    setError(await apply(fn));
    setBusy(false);
  }
  async function remove() {
    if (!window.confirm(`Delete "${post.title}"? It is deleted for everybody, with its comments.`)) return;
    setBusy(true);
    const r = await deletePost(post.id);
    setBusy(false);
    if (r.error !== undefined) setError(r.error);
    else onDeleted?.();
  }

  const late = Boolean(post.confirmBy && post.confirmBy < dates.today);
  return (
    <article
      data-post-id={post.id}
      className={cn(
        "overflow-hidden rounded-[14px] border border-nq-line bg-white",
        isNew && "border-l-[3px] border-l-nq-acc",
      )}
    >
      <div className="px-[18px] pt-4">
        <div className="flex items-start gap-3">
          {post.asService ? (
            <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-nq-accbg text-base font-medium text-nq-acc">
              {serviceName.trim().charAt(0).toUpperCase() || "N"}
            </span>
          ) : (
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-nq-accbg text-[13px] font-medium text-nq-acc">
              {initials(post.authorName)}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="font-medium">{from}</span>
              {post.asService && post.canManage && <span className="text-xs text-nq-ink3">written by {post.authorName}</span>}
              {post.audienceLabel && (
                <span className="truncate rounded-md bg-nq-page px-1.5 py-px text-xs text-nq-ink2" title={post.audienceLabel}>
                  To {post.audienceLabel}
                </span>
              )}
            </p>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-nq-ink3">
              {post.publishedAt ? (
                <span title={formatDateTime(post.publishedAt, dates.dateFormat, dates.timeZone)}>{timeAgo(post.publishedAt, dates)}</span>
              ) : (
                <Pill tone={STATUS_TEXT[post.status].tone}>{STATUS_TEXT[post.status].label}</Pill>
              )}
              {post.editedAt && <span>· Edited</span>}
              {post.pinned && (
                <span className="inline-flex items-center gap-0.5 text-nq-acc">
                  <Pin className="size-3" strokeWidth={2} /> Pinned
                </span>
              )}
              {isNew && <span className="font-medium text-nq-acc">New</span>}
            </p>
          </div>
          {post.canManage && (onEdit || onDeleted) && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button type="button" aria-label="More" className="rounded-md p-1 text-nq-ink3 hover:bg-nq-hover hover:text-nq-ink2">
                  <MoreHorizontal className="size-5" strokeWidth={1.75} />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {onEdit && post.status !== "waiting" && (
                  <DropdownMenuItem onSelect={() => onEdit(post)}>
                    <Pencil className="size-4" strokeWidth={1.75} /> Edit
                  </DropdownMenuItem>
                )}
                {onDeleted && (
                  <DropdownMenuItem onSelect={() => void remove()} className="text-nq-bad">
                    <Trash2 className="size-4" strokeWidth={1.75} /> Delete
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        <h2 className="mt-3 text-[17px] font-medium leading-snug">
          {linkTitle ? (
            <Link href={`/noticeboard/${post.id}`} className="hover:underline">
              {post.title}
            </Link>
          ) : (
            post.title
          )}
        </h2>
        <RichTextView doc={post.body} links={post.links} className="mt-1.5 space-y-2 text-sm leading-relaxed text-nq-ink" />
        <Documents files={post.files} links={post.links} />
        <Photos files={post.files} links={post.links} />
        <div className="h-3.5" />
      </div>

      {post.confirm && published && !post.canManage && (
        post.confirmedAt ? (
          <div className="flex items-center gap-2.5 bg-nq-okbg px-[18px] py-2.5 text-[13px] text-nq-ok">
            <CheckCircle2 className="size-[18px]" strokeWidth={1.75} />
            {CONFIRM_TEXT[post.confirm].done} · {formatDate(post.confirmedAt, dates.dateFormat, dates.timeZone)}
          </div>
        ) : (
          <div className={cn("flex flex-wrap items-center gap-2.5 px-[18px] py-2.5 text-[13px]", late ? "bg-nq-badbg text-nq-bad" : "bg-nq-warnbg text-nq-warn")}>
            <CircleAlert className="size-[18px]" strokeWidth={1.75} />
            <span>
              {CONFIRM_TEXT[post.confirm].band}
              {post.confirmBy && ` by ${formatDate(post.confirmBy, dates.dateFormat, dates.timeZone)}`}
            </span>
            <Button size="sm" className="ml-auto" disabled={busy} onClick={() => act(() => confirmPost(post.id))}>
              {CONFIRM_TEXT[post.confirm].button}
            </Button>
          </div>
        )
      )}

      {post.canManage && post.stats && (
        <Link
          href={`/noticeboard/${post.id}`}
          className="flex flex-wrap gap-x-4 border-t border-nq-line px-[18px] py-2 text-[13px] text-nq-acc hover:bg-nq-page"
        >
          <span>
            Seen by {post.stats.seen} of {post.stats.reach}
          </span>
          {post.confirm && (
            <span>
              Confirmed by {post.stats.confirmed} of {post.stats.reach}
              {post.confirmBy && ` · by ${formatDate(post.confirmBy, dates.dateFormat, dates.timeZone)}`}
            </span>
          )}
        </Link>
      )}

      {published && (post.likes > 0 || post.commentCount > 0) && (
        <div className="flex justify-between border-t border-nq-line px-[18px] pt-2 text-[12.5px] text-nq-ink3">
          <span className="inline-flex items-center gap-1">
            {post.likes > 0 && (
              <>
                <span className="flex size-[18px] items-center justify-center rounded-full bg-nq-acc">
                  <ThumbsUp className="size-2.5 text-white" strokeWidth={2.5} />
                </span>
                {post.liked ? (post.likes === 1 ? "You" : `You and ${post.likes - 1} other${post.likes === 2 ? "" : "s"}`) : post.likes}
              </>
            )}
          </span>
          {post.commentCount > 0 && (
            <button type="button" onClick={() => setWriting(true)} className="hover:underline">
              {post.commentCount} comment{post.commentCount === 1 ? "" : "s"}
            </button>
          )}
        </div>
      )}

      {canReact && (
        <div className={cn("flex gap-1 px-2.5 pb-1.5 pt-1", !(post.likes > 0 || post.commentCount > 0) && "border-t border-nq-line")}>
          <button
            type="button"
            disabled={busy}
            onClick={() => act(() => likePost(post.id, !post.liked))}
            className={cn(
              "flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-[13px] font-medium text-nq-ink2 hover:bg-nq-hover",
              post.liked && "text-nq-acc",
            )}
          >
            <ThumbsUp className="size-[17px]" strokeWidth={1.75} /> Like
          </button>
          <button
            type="button"
            onClick={() => setWriting(true)}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-[13px] font-medium text-nq-ink2 hover:bg-nq-hover"
          >
            <MessageCircle className="size-[17px]" strokeWidth={1.75} /> Comment
          </button>
        </div>
      )}
      {error && <p className="px-[18px] pb-2 text-xs text-nq-bad">{error}</p>}

      {published && (
        <CommentThread
          comments={post.comments}
          dates={dates}
          myName={myName}
          canReact={canReact}
          writing={writing}
          actions={{
            add: (parentId, text) => apply(() => addComment(post.id, parentId, text)),
            like: (id, on) => apply(() => likeComment(post.id, id, on)),
            remove: (id) => apply(() => deleteComment(post.id, id)),
          }}
        />
      )}
    </article>
  );
}
