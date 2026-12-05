"use client";

import { FileText, Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDate, type DateFormat } from "@/lib/date-format";
import { initials } from "@/lib/time-ago";

// Pieza común of Chat and Helpdesk (Irene, 06/12/2026: "Sí, decidido"; docs/base-helpdesk.md and docs/base-chat.md,
// "Piezas comunes"): a conversation read from top to bottom. Author with role, time, plain text with line breaks and
// links, files, day separators and grey lines of activity ("Anna Lee took the ticket"). Two looks: "rows" (Helpdesk:
// every message full width) and "bubbles" (Chat: mine on the right). A second kind of message, the note, shows in
// yellow (Helpdesk's internal notes). The comments of the Noticeboard and Ideas are another piece
// (components/comments/comment-thread.tsx), with likes and replies.

export type ThreadFile = { name: string; type: string; size: number; url: string | null };

export type ThreadItem =
  | {
      id: string;
      kind: "message" | "note";
      authorName: string;
      /** "Coordinator", "Parent", "NQSphere support". */
      authorRole: string;
      /** ISO timestamp. */
      at: string;
      /** Plain text: line breaks are kept and links can be clicked. */
      body: string;
      files: ThreadFile[];
      /** Written by the person who is reading (bubbles go on the right). */
      mine: boolean;
      // Optional, used by Chat (docs/base-chat.md): changed after sending, deleted ("Message deleted"), a word after
      // the time ("Seen") and the names mentioned in it (shown in bold: "@Sarah Jones").
      edited?: boolean;
      deleted?: boolean;
      status?: string;
      highlight?: string[];
    }
  | { id: string; kind: "activity"; text: string; at: string };

type Dates = { dateFormat: DateFormat; timeZone: string };

const URL_RE = /\b(https?:\/\/[^\s<>"']+|mailto:[^\s<>"']+)/gi;

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Plain text with its links made clickable. Nothing else is read as markup. highlight: names that show in bold when
 * they come after an @ (the mentions of Chat).
 */
export function PlainText({ text, className, highlight }: { text: string; className?: string; highlight?: string[] }) {
  const names = (highlight ?? []).filter(Boolean);
  if (names.length) {
    const re = new RegExp(`(@(?:${names.map(escapeRe).join("|")}))`, "g");
    return (
      <p className={cn("whitespace-pre-wrap break-words", className)}>
        {text.split(re).map((part, i) =>
          i % 2 === 1 ? (
            <strong key={i} className="font-semibold">
              {part}
            </strong>
          ) : (
            <Linked key={i} text={part} />
          ),
        )}
      </p>
    );
  }
  return (
    <p className={cn("whitespace-pre-wrap break-words", className)}>
      <Linked text={text} />
    </p>
  );
}

function Linked({ text }: { text: string }) {
  const parts: React.ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(URL_RE)) {
    const start = m.index ?? 0;
    // A full stop or a bracket at the end belongs to the sentence, not to the link.
    const url = m[0].replace(/[.,;:!?)\]]+$/, "");
    if (start > last) parts.push(text.slice(last, start));
    parts.push(
      <a key={start} href={url} target="_blank" rel="noopener noreferrer" className="text-nq-acc underline underline-offset-2">
        {url}
      </a>,
    );
    last = start + url.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}

function Avatar({ name }: { name: string }) {
  return (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-nq-accbg text-[11px] font-medium text-nq-acc">
      {initials(name)}
    </span>
  );
}

function Files({ files }: { files: ThreadFile[] }) {
  if (!files.length) return null;
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {files.map((f, i) =>
        f.url && f.type.startsWith("audio/") ? (
          // A voice message of Chat.
          <audio key={i} controls preload="none" src={f.url} className="h-10 max-w-[260px]" />
        ) : f.url && f.type.startsWith("image/") ? (
          <a key={i} href={f.url} target="_blank" rel="noopener noreferrer" title={f.name}>
            {/* eslint-disable-next-line @next/next/no-img-element -- signed link of the private bucket, valid 1 hour */}
            <img src={f.url} alt={f.name} className="h-24 max-w-[200px] rounded-lg border border-nq-line object-cover" />
          </a>
        ) : (
          <a
            key={i}
            href={f.url ?? undefined}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              "inline-flex max-w-[260px] items-center gap-1.5 rounded-lg border border-nq-line bg-white px-2.5 py-1.5 text-[13px]",
              f.url ? "hover:bg-nq-hover" : "pointer-events-none opacity-60",
            )}
          >
            <FileText className="size-4 shrink-0 text-nq-ink3" strokeWidth={1.75} />
            <span className="truncate">{f.name}</span>
          </a>
        ),
      )}
    </div>
  );
}

function timeOf(iso: string, d: Dates) {
  return new Intl.DateTimeFormat("en-AU", { timeZone: d.timeZone, hour: "numeric", minute: "2-digit", hour12: true })
    .format(new Date(iso))
    .replace(/\s/g, " ");
}

function dayKey(iso: string, timeZone: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone }).format(new Date(iso));
}

function dayLabel(iso: string, d: Dates) {
  const key = dayKey(iso, d.timeZone);
  const today = dayKey(new Date().toISOString(), d.timeZone);
  const yesterday = dayKey(new Date(Date.now() - 86_400_000).toISOString(), d.timeZone);
  if (key === today) return "Today";
  if (key === yesterday) return "Yesterday";
  return formatDate(iso, d.dateFormat, d.timeZone);
}

export function MessageList({
  items,
  look,
  dates,
  noteLabel = "Internal note",
  menu,
}: {
  items: ThreadItem[];
  look: "rows" | "bubbles";
  dates: Dates;
  /** What a note says next to its author. */
  noteLabel?: string;
  /** Buttons for a message (Chat: Edit and Delete of one's own), shown next to it. */
  menu?: (item: Extract<ThreadItem, { kind: "message" | "note" }>) => React.ReactNode;
}) {
  // The day of each message, to draw a separator where the day changes.
  const days = items.map((m) => dayKey(m.at, dates.timeZone));
  return (
    <div className="space-y-3">
      {items.map((m, i) => {
        const separator =
          i === 0 || days[i] !== days[i - 1] ? (
            <div className="flex items-center gap-3 py-1 text-[11px] uppercase tracking-wide text-nq-ink3">
              <span className="h-px flex-1 bg-nq-line" />
              {dayLabel(m.at, dates)}
              <span className="h-px flex-1 bg-nq-line" />
            </div>
          ) : null;

        if (m.kind === "activity") {
          return (
            <div key={m.id}>
              {separator}
              <p className="text-center text-xs text-nq-ink3">
                {m.text} · {timeOf(m.at, dates)}
              </p>
            </div>
          );
        }

        const note = m.kind === "note";
        const after = [m.edited && !m.deleted ? "edited" : "", m.status ?? ""].filter(Boolean).join(" · ");
        const body = m.deleted ? (
          <p className="italic opacity-75">Message deleted</p>
        ) : (
          <>
            {m.body && <PlainText text={m.body} highlight={m.highlight} />}
            <Files files={m.files} />
          </>
        );
        const buttons = !m.deleted && menu ? menu(m) : null;
        if (look === "bubbles") {
          return (
            <div key={m.id}>
              {separator}
              <div className={cn("group flex gap-2", m.mine && "flex-row-reverse")}>
                {!m.mine && <Avatar name={m.authorName} />}
                <div className={cn("max-w-[75%]", m.mine && "items-end text-right")}>
                  {!m.mine && (
                    <p className="mb-0.5 text-xs text-nq-ink3">
                      <span className="font-medium text-nq-ink2">{m.authorName}</span>
                      {m.authorRole && ` · ${m.authorRole}`}
                    </p>
                  )}
                  <div
                    className={cn(
                      "inline-block rounded-2xl px-3.5 py-2 text-left text-sm",
                      note ? "bg-amber-50 ring-1 ring-amber-200" : m.mine ? "bg-nq-acc text-white" : "bg-nq-page",
                    )}
                  >
                    {body}
                  </div>
                  <p className="mt-0.5 text-[11px] text-nq-ink3">
                    {timeOf(m.at, dates)}
                    {after && ` · ${after}`}
                  </p>
                </div>
                {buttons && <div className="self-center opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">{buttons}</div>}
              </div>
            </div>
          );
        }

        return (
          <div key={m.id}>
            {separator}
            <div className={cn("flex gap-3 rounded-xl px-3 py-2.5", note && "bg-amber-50 ring-1 ring-amber-200")}>
              <Avatar name={m.authorName} />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-x-2 text-[13px]">
                  <span className="font-medium">{m.authorName}</span>
                  <span className="text-xs text-nq-ink3">
                    {note ? (
                      <span className="inline-flex items-center gap-1 text-amber-700">
                        <Lock className="size-3" strokeWidth={2} /> {noteLabel}
                      </span>
                    ) : (
                      m.authorRole
                    )}
                    {" · "}
                    {timeOf(m.at, dates)}
                    {after && ` · ${after}`}
                  </span>
                </p>
                <div className="mt-1 text-sm">{body}</div>
              </div>
              {buttons}
            </div>
          </div>
        );
      })}
    </div>
  );
}
