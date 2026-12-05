"use client";

import { useState } from "react";
import { Send, ThumbsUp, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { initials, timeAgo } from "@/lib/time-ago";
import type { DateFormat } from "@/lib/date-format";

// Comments with likes and one level of replies, like Facebook (Irene, 05/12/2026, Noticeboard: "debe ser como
// Facebook"). Pieza común: the screen gives the comments and what to do; it keeps them in its own tables
// (docs/base-updates.md, "Plan técnico" point 5).

export type ThreadComment = {
  id: string;
  parentId: string | null;
  authorName: string;
  body: string;
  createdAt: string;
  likes: number;
  liked: boolean;
  canDelete: boolean;
};

type Dates = { dateFormat: DateFormat; timeZone: string };
/** Each action answers with the error, or null when it worked (the screen then gives the new comments). */
export type ThreadActions = {
  add: (parentId: string | null, text: string) => Promise<string | null>;
  like: (commentId: string, on: boolean) => Promise<string | null>;
  remove: (commentId: string) => Promise<string | null>;
};

const SHOWN = 2;

function Avatar({ name, small }: { name: string; small?: boolean }) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-nq-accbg font-medium text-nq-acc",
        small ? "size-6 text-[10px]" : "size-8 text-[11px]",
      )}
    >
      {initials(name)}
    </span>
  );
}

function Writer({
  myName,
  placeholder,
  onSend,
  autoFocus,
  small,
}: {
  myName: string;
  placeholder: string;
  onSend: (text: string) => Promise<string | null>;
  autoFocus?: boolean;
  small?: boolean;
}) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function send() {
    if (!text.trim() || busy) return;
    setBusy(true);
    const err = await onSend(text);
    setBusy(false);
    if (err) setError(err);
    else {
      setText("");
      setError(null);
    }
  }
  return (
    <div className="flex items-start gap-2">
      <Avatar name={myName} small={small} />
      <div className="flex-1">
        <div className="flex items-end gap-1 rounded-[18px] bg-nq-page px-3.5 py-1.5">
          <textarea
            value={text}
            autoFocus={autoFocus}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void send();
              }
            }}
            rows={1}
            maxLength={2000}
            placeholder={placeholder}
            aria-label={placeholder}
            className="max-h-32 min-h-[22px] flex-1 resize-none bg-transparent py-0.5 text-[13px] outline-none [field-sizing:content]"
          />
          <button
            type="button"
            onClick={() => void send()}
            disabled={!text.trim() || busy}
            aria-label="Send"
            className="rounded-full p-1 text-nq-acc hover:bg-white disabled:text-nq-ink3"
          >
            <Send className="size-4" strokeWidth={1.75} />
          </button>
        </div>
        {error && <p className="mt-1 text-xs text-nq-bad">{error}</p>}
      </div>
    </div>
  );
}

function One({
  c,
  dates,
  actions,
  onReply,
  canReact,
  small,
}: {
  c: ThreadComment;
  dates: Dates;
  actions: ThreadActions;
  onReply: (() => void) | null;
  canReact: boolean;
  small?: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function act(fn: () => Promise<string | null>) {
    if (busy) return;
    setBusy(true);
    const err = await fn();
    setBusy(false);
    setError(err);
  }
  return (
    <div className="flex items-start gap-2">
      <Avatar name={c.authorName} small={small} />
      <div className="min-w-0 flex-1">
        <div className="relative inline-block max-w-full rounded-[14px] bg-nq-page px-3 py-1.5">
          <p className="text-[12.5px] font-medium">{c.authorName}</p>
          <p className="whitespace-pre-wrap break-words text-[13px]">{c.body}</p>
          {c.likes > 0 && (
            <span className="absolute -bottom-2 right-1 inline-flex items-center gap-0.5 rounded-full border border-nq-line bg-white px-1.5 text-[11px] text-nq-ink2 shadow-sm">
              <ThumbsUp className="size-3 text-nq-acc" strokeWidth={2} />
              {c.likes}
            </span>
          )}
        </div>
        <div className="mt-0.5 flex items-center gap-3 pl-3 text-xs text-nq-ink3">
          {canReact && (
            <button
              type="button"
              onClick={() => act(() => actions.like(c.id, !c.liked))}
              className={cn("font-medium hover:underline", c.liked && "text-nq-acc")}
            >
              Like
            </button>
          )}
          {canReact && onReply && (
            <button type="button" onClick={onReply} className="font-medium hover:underline">
              Reply
            </button>
          )}
          <span>{timeAgo(c.createdAt, dates)}</span>
          {c.canDelete && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm("Delete this comment?")) void act(() => actions.remove(c.id));
              }}
              aria-label="Delete comment"
              className="hover:text-nq-bad"
            >
              <Trash2 className="size-3.5" strokeWidth={1.75} />
            </button>
          )}
        </div>
        {error && <p className="mt-0.5 pl-3 text-xs text-nq-bad">{error}</p>}
      </div>
    </div>
  );
}

/**
 * The comments of something. Shows the last two and "View N more comments"; each one with Like and Reply.
 * `canReact`: may comment and like (false: only reads them).
 */
export function CommentThread({
  comments,
  dates,
  myName,
  actions,
  canReact,
  writing,
}: {
  comments: ThreadComment[];
  dates: Dates;
  myName: string;
  actions: ThreadActions;
  canReact: boolean;
  /** Show the box to write (after "Comment" is pressed, or always when there are comments). */
  writing: boolean;
}) {
  const [all, setAll] = useState(false);
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const top = comments.filter((c) => !c.parentId);
  const repliesOf = (id: string) => comments.filter((c) => c.parentId === id);
  const shown = all ? top : top.slice(-SHOWN);
  const hidden = top.length - shown.length;

  if (!top.length && !(writing && canReact)) return null;
  return (
    <div className="space-y-3 border-t border-nq-line px-[18px] py-3">
      {hidden > 0 && (
        <button type="button" onClick={() => setAll(true)} className="text-[13px] font-medium text-nq-ink2 hover:underline">
          View {hidden} more comment{hidden === 1 ? "" : "s"}
        </button>
      )}
      {shown.map((c) => (
        <div key={c.id} className="space-y-2">
          <One c={c} dates={dates} actions={actions} canReact={canReact} onReply={() => setReplyTo(c.id)} />
          {(repliesOf(c.id).length > 0 || replyTo === c.id) && (
            <div className="space-y-2 pl-10">
              {repliesOf(c.id).map((r) => (
                <One key={r.id} c={r} dates={dates} actions={actions} canReact={canReact} onReply={() => setReplyTo(c.id)} small />
              ))}
              {replyTo === c.id && canReact && (
                <Writer
                  myName={myName}
                  small
                  autoFocus
                  placeholder={`Reply to ${c.authorName}...`}
                  onSend={async (text) => {
                    const err = await actions.add(c.id, text);
                    if (!err) setReplyTo(null);
                    return err;
                  }}
                />
              )}
            </div>
          )}
        </div>
      ))}
      {canReact && (writing || top.length > 0) && (
        <Writer myName={myName} placeholder="Write a comment..." autoFocus={writing && !top.length} onSend={(t) => actions.add(null, t)} />
      )}
    </div>
  );
}
