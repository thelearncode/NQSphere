"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AtSign, BellOff, Eye, PanelRight, Pencil, Phone, Plus, Search, Trash2, Users, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/app-shell/modal";
import { FormError, textareaClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { MessageList, type ThreadItem } from "@/components/messages/message-list";
import { MessageBox } from "@/components/messages/message-box";
import { ChatInfo } from "@/components/chat/chat-info";
import { NewChat } from "@/components/chat/new-chat";
import { VoiceButton } from "@/components/chat/voice-button";
import { createClient } from "@/lib/supabase/client";
import { formatDate, type DateFormat } from "@/lib/date-format";
import { initials, timeAgo } from "@/lib/time-ago";
import { deleteMessage, editMessage, loadOlder, markRead, sendMessage } from "@/lib/chat/actions";
import {
  DAY_LABELS,
  MAX_MESSAGE_FILES,
  MESSAGE_MAX,
  type ChatMessage,
  type ChatPerson,
  type Conversation,
  type InboxRow,
} from "@/lib/chat/types";

// Communications -> Chats (docs/base-chat.md; boceto docs/mockups/nqsphere-chat.html). One screen for every role:
// staff see the inbox on the left and the open chat on the right; a parent sees only her one chat. New messages
// arrive by Supabase Realtime (the page reloads its data; nothing is asked every few seconds).

type Dates = { dateFormat: DateFormat; timeZone: string };

/** Hears every new or changed message she can read (RLS) and reloads the page's data. */
function useLiveChats() {
  const router = useRouter();
  useEffect(() => {
    const supabase = createClient();
    let wait: ReturnType<typeof setTimeout> | null = null;
    const channel = supabase
      .channel("chats-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "chat_messages" }, () => {
        if (wait) clearTimeout(wait);
        wait = setTimeout(() => router.refresh(), 250);
      })
      .subscribe();
    return () => {
      if (wait) clearTimeout(wait);
      void supabase.removeChannel(channel);
    };
  }, [router]);
}

export function ChatScreen({
  inbox,
  conversation,
  myId,
  myName,
  myRole,
  dates,
  people,
  serviceName,
  parentMode,
  header,
}: {
  inbox: InboxRow[];
  conversation: Conversation | null;
  myId: string;
  myName: string;
  myRole: string;
  dates: Dates;
  people: ChatPerson[];
  serviceName: string;
  /** A parent: only her chat, no inbox. */
  parentMode: boolean;
  /** The title row (with My chats | Parent chats for those who oversee). */
  header: React.ReactNode;
}) {
  useLiveChats();
  const [newOpen, setNewOpen] = useState(false);

  if (parentMode) {
    return (
      <div>
        {header}
        <div className="mt-4 flex h-[calc(100svh-150px)] min-h-[420px] flex-col overflow-hidden rounded-[14px] border border-nq-line bg-white">
          {conversation ? (
            <ConversationView
              key={conversation.detail.id}
              conversation={conversation}
              myId={myId}
              myName={myName}
              myRole={myRole}
              dates={dates}
              people={people}
              serviceName={serviceName}
              parentMode
            />
          ) : (
            <p className="m-auto max-w-sm text-center text-sm text-nq-ink3">
              Your chat opens when your child has an educator. Ask the service if you think it should be here.
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div>
      {header}
      <div className="mt-4 grid h-[calc(100svh-150px)] min-h-[480px] grid-cols-[300px_minmax(0,1fr)] overflow-hidden rounded-[14px] border border-nq-line bg-white">
        <Inbox rows={inbox} openId={conversation?.detail.id ?? null} dates={dates} onNew={() => setNewOpen(true)} canStart={people.length > 0} />
        {conversation ? (
          <ConversationView
            key={conversation.detail.id}
            conversation={conversation}
            myId={myId}
            myName={myName}
            myRole={myRole}
            dates={dates}
            people={people}
            serviceName={serviceName}
            parentMode={false}
          />
        ) : (
          <div className="m-auto max-w-xs text-center text-sm text-nq-ink3">
            <p>Choose a chat, or start a new one.</p>
            {people.length > 0 && (
              <Button type="button" className="mt-3" onClick={() => setNewOpen(true)}>
                <Plus strokeWidth={1.75} /> New chat
              </Button>
            )}
          </div>
        )}
      </div>
      <NewChat open={newOpen} onClose={() => setNewOpen(false)} people={people} serviceName={serviceName} />
    </div>
  );
}

// ---- The inbox ----

const CHIPS = [
  { key: "all", label: "All" },
  { key: "unread", label: "Unread" },
  { key: "parents", label: "Parents" },
  { key: "team", label: "Team" },
] as const;

function Inbox({
  rows,
  openId,
  dates,
  onNew,
  canStart,
}: {
  rows: InboxRow[];
  openId: string | null;
  dates: Dates;
  onNew: () => void;
  canStart: boolean;
}) {
  const [q, setQ] = useState("");
  const [chip, setChip] = useState<(typeof CHIPS)[number]["key"]>("all");
  const shown = rows.filter((r) => {
    if (chip === "unread" && !r.unread) return false;
    if (chip === "parents" && r.kind !== "parent") return false;
    if (chip === "team" && r.kind === "parent") return false;
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const text = `${r.title} ${r.subtitle ?? ""} ${r.preview}`.toLowerCase();
    return words.every((w) => text.includes(w));
  });

  return (
    <div className="flex min-h-0 flex-col border-r border-nq-line">
      <div className="space-y-2 border-b border-nq-line p-3">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-nq-ink3" strokeWidth={1.75} />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search chats" className="h-8 pl-8" />
          </div>
          {canStart && (
            <Button type="button" size="sm" onClick={onNew} aria-label="New chat" title="New chat">
              <Plus strokeWidth={2} />
            </Button>
          )}
        </div>
        <div className="flex gap-1">
          {CHIPS.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => setChip(c.key)}
              className={cn(
                "rounded-full px-2.5 py-0.5 text-xs",
                chip === c.key ? "bg-nq-ink text-white" : "bg-nq-page text-nq-ink2 hover:bg-nq-line",
              )}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>
      <ul className="min-h-0 flex-1 overflow-y-auto">
        {shown.map((r) => (
          <li key={r.id}>
            <Link
              href={`/chats?c=${r.id}`}
              className={cn(
                "flex gap-2.5 border-b border-nq-line/60 px-3 py-2.5 hover:bg-nq-page",
                r.id === openId && "bg-nq-accbg hover:bg-nq-accbg",
              )}
            >
              <span
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-full text-[11px] font-medium",
                  r.kind === "group" ? "bg-nq-page text-nq-ink2" : r.kind === "parent" ? "bg-nq-okbg text-nq-ok" : "bg-nq-accbg text-nq-acc",
                )}
              >
                {r.kind === "group" ? <Users className="size-4" strokeWidth={1.75} /> : initials(r.title)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline gap-2">
                  <span className={cn("truncate text-[13px]", r.unread ? "font-semibold" : "font-medium")}>{r.title}</span>
                  <span className="ml-auto shrink-0 text-[11px] text-nq-ink3">{r.lastAt ? timeAgo(r.lastAt, dates) : ""}</span>
                </span>
                {r.subtitle && <span className="block truncate text-[11px] text-nq-ink3">{r.subtitle}</span>}
                <span className="flex items-center gap-1.5">
                  <span className={cn("truncate text-xs", r.unread ? "text-nq-ink" : "text-nq-ink3")}>{r.preview}</span>
                  <span className="ml-auto flex shrink-0 items-center gap-1">
                    {r.muted && <BellOff className="size-3 text-nq-ink3" strokeWidth={1.75} aria-label="Muted" />}
                    {r.mentioned && r.unread > 0 && <AtSign className="size-3.5 text-nq-acc" strokeWidth={2} aria-label="You are mentioned" />}
                    {r.unread > 0 && (
                      <span
                        className={cn(
                          "min-w-[18px] rounded-full px-1.5 text-center text-[10px] font-medium leading-[18px]",
                          r.muted && !r.mentioned ? "bg-nq-line text-nq-ink2" : "bg-nq-acc text-white",
                        )}
                      >
                        {r.unread}
                      </span>
                    )}
                  </span>
                </span>
              </span>
            </Link>
          </li>
        ))}
        {!shown.length && (
          <li className="px-4 py-8 text-center text-[13px] text-nq-ink3">{rows.length ? "No chats found." : "No chats yet."}</li>
        )}
      </ul>
    </div>
  );
}

// ---- One conversation ----

export function ConversationView({
  conversation,
  myId,
  myName,
  myRole,
  dates,
  people,
  serviceName,
  parentMode,
  onClose,
  onChanged,
}: {
  conversation: Conversation;
  myId: string;
  myName: string;
  myRole: string;
  dates: Dates;
  people: ChatPerson[];
  serviceName: string;
  parentMode: boolean;
  /** In the side panel of a record (chat-panel.tsx): it has an X instead of the information window. */
  onClose?: () => void;
  /** After sending, editing or deleting: the side panel reads its messages again. */
  onChanged?: () => void;
}) {
  const { detail } = conversation;
  const [older, setOlder] = useState<ChatMessage[]>([]);
  const [more, setMore] = useState(conversation.more);
  const [loading, setLoading] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [editing, setEditing] = useState<ChatMessage | null>(null);
  const [deleting, setDeleting] = useState<ChatMessage | null>(null);
  const [editText, setEditText] = useState("");
  const { pending, error, setError, run } = useAction();
  const scroller = useRef<HTMLDivElement>(null);
  const keepFrom = useRef<number | null>(null);

  const messages = useMemo(() => {
    const seen = new Set(conversation.messages.map((m) => m.id));
    return [...older.filter((m) => !seen.has(m.id)), ...conversation.messages];
  }, [older, conversation.messages]);
  const lastId = messages.at(-1)?.id ?? "";

  // At the bottom when it opens and when something new arrives; where it was after loading older messages.
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    if (keepFrom.current !== null) {
      el.scrollTop = el.scrollHeight - keepFrom.current;
      keepFrom.current = null;
    } else {
      el.scrollTop = el.scrollHeight;
    }
  }, [lastId, older.length]);

  // Read: when it is open and on screen (the ball of the bar and the inbox go down).
  useEffect(() => {
    const read = () => {
      if (document.visibilityState === "visible") void markRead(detail.id);
    };
    read();
    document.addEventListener("visibilitychange", read);
    return () => document.removeEventListener("visibilitychange", read);
  }, [detail.id, lastId]);

  async function loadEarlier() {
    const first = messages[0];
    if (!first || loading) return;
    setLoading(true);
    const r = await loadOlder(detail.id, first.at);
    setLoading(false);
    if ("error" in r) {
      setError(r.error);
      return;
    }
    keepFrom.current = scroller.current ? scroller.current.scrollHeight - scroller.current.scrollTop : null;
    setOlder((o) => [...r.messages, ...o]);
    setMore(r.more);
  }

  const names = new Map(detail.members.map((m) => [m.id, m.name]));
  // Seen (direct and parent chats): under the last message of mine the others have read.
  const seenId =
    detail.kind !== "group" && detail.othersReadAt
      ? [...messages].reverse().find((m) => m.senderId === myId && m.kind === "message" && !m.deleted && m.at <= detail.othersReadAt!)?.id
      : undefined;
  const items: ThreadItem[] = messages.map((m) =>
    m.kind === "event"
      ? { id: m.id, kind: "activity", text: m.body, at: m.at }
      : {
          id: m.id,
          kind: "message",
          authorName: m.senderName,
          authorRole: m.senderRole,
          at: m.at,
          body: m.body,
          files: m.files.map((f) => ({ name: f.name, type: f.type, size: f.size, url: f.url })),
          mine: m.senderId === myId,
          edited: m.edited,
          deleted: m.deleted,
          status: m.id === seenId ? "Seen" : undefined,
          highlight: m.mentions.map((id) => names.get(id)).filter((n): n is string => Boolean(n)),
        },
  );
  const byId = new Map(messages.map((m) => [m.id, m]));

  const reading = detail.supervisor && !detail.joined;
  const mentionable =
    detail.kind === "group" ? detail.members.filter((m) => m.id !== myId).map((m) => ({ id: m.id, name: m.name })) : undefined;
  const educators = detail.members.filter((m) => m.role === "Educator" || m.role === "Assistant");

  return (
    <div className={cn("grid min-h-0 flex-1", infoOpen ? "grid-cols-[minmax(0,1fr)_340px]" : "grid-cols-1")}>
      <div className="flex min-h-0 flex-col">
        {/* Header */}
        <div className="flex items-start gap-3 border-b border-nq-line px-4 py-3">
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-[15px] font-medium">{detail.title}</h2>
            {parentMode ? (
              <div className="mt-1 space-y-0.5">
                {educators.map((e) => (
                  <p key={e.id} className="text-xs text-nq-ink2">
                    <span className="font-medium">{e.name}</span>
                    <span className="text-nq-ink3"> · {e.role}</span>
                    {e.days?.length ? <span className="text-nq-ink3"> · {e.days.map((d) => DAY_LABELS[d] ?? d).join(", ")}</span> : null}
                    {e.hours ? <span className="text-nq-ink3"> · {e.hours}</span> : null}
                    {e.phone ? (
                      <a href={`tel:${e.phone.replace(/[^\d+]/g, "")}`} className="ml-1 inline-flex items-center gap-1 text-nq-acc hover:underline">
                        <Phone className="size-3" strokeWidth={2} /> {e.phone}
                      </a>
                    ) : null}
                  </p>
                ))}
              </div>
            ) : (
              <p className="flex flex-wrap items-center gap-x-2 text-xs text-nq-ink3">
                {detail.subtitle && <span>{detail.subtitle}</span>}
                {detail.kind === "group" && <span>{detail.members.length} members</span>}
                {detail.kind === "parent" && (
                  <span className="inline-flex items-center gap-1" title="The coordinators and the Service Admin can read this chat.">
                    <Eye className="size-3.5" strokeWidth={1.75} /> Coordinators can read
                  </span>
                )}
              </p>
            )}
          </div>
          {onClose ? (
            <button type="button" onClick={onClose} aria-label="Close the chat" title="Close" className="rounded-md p-1.5 text-nq-ink3 hover:bg-nq-hover hover:text-nq-ink2">
              <X className="size-4" strokeWidth={1.75} />
            </button>
          ) : (
          <button
            type="button"
            onClick={() => setInfoOpen((o) => !o)}
            aria-label="Info"
            title={detail.kind === "direct" ? "Files" : "Info"}
            className={cn("rounded-md p-1.5 text-nq-ink3 hover:bg-nq-hover hover:text-nq-ink2", infoOpen && "bg-nq-page text-nq-ink2")}
          >
            <PanelRight className="size-4" strokeWidth={1.75} />
          </button>
          )}
        </div>

        {reading && (
          <p className="border-b border-nq-line bg-nq-warnbg px-4 py-2 text-xs text-nq-warn">
            You are reading this chat as {myRole.toLowerCase() || "supervisor"}. If you write, you join the chat and everyone in it sees your message.
          </p>
        )}

        {/* Messages */}
        <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
          {more && (
            <div className="mb-3 text-center">
              <Button type="button" variant="outline" size="sm" disabled={loading} onClick={loadEarlier}>
                {loading ? "Loading..." : "Load earlier messages"}
              </Button>
            </div>
          )}
          {!more && detail.since && (
            <p className="mb-3 text-center text-xs text-nq-ink3">
              You see this chat from {formatDate(detail.since, dates.dateFormat, dates.timeZone)}, the day you started with the children.
            </p>
          )}
          {items.length ? (
            <MessageList
              items={items}
              look="bubbles"
              dates={dates}
              menu={(item) => {
                const m = byId.get(item.id);
                if (!m || !item.mine || m.kind !== "message") return null;
                return (
                  <span className="flex gap-0.5">
                    {m.body && (
                      <button
                        type="button"
                        aria-label="Edit the message"
                        title="Edit"
                        onClick={() => {
                          setEditText(m.body);
                          setEditing(m);
                        }}
                        className="rounded p-1 text-nq-ink3 hover:bg-nq-hover hover:text-nq-ink2"
                      >
                        <Pencil className="size-3.5" strokeWidth={1.75} />
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label="Delete the message"
                      title="Delete"
                      onClick={() => setDeleting(m)}
                      className="rounded p-1 text-nq-ink3 hover:bg-nq-hover hover:text-nq-bad"
                    >
                      <Trash2 className="size-3.5" strokeWidth={1.75} />
                    </button>
                  </span>
                );
              }}
            />
          ) : (
            <p className="py-10 text-center text-sm text-nq-ink3">
              {parentMode ? "Write to your educators here." : detail.kind === "parent" ? "No messages yet with this parent." : "No messages yet."}
            </p>
          )}
        </div>

        {/* Writing */}
        <div className="border-t border-nq-line p-3">
          <FormError message={voiceError ?? error} />
          <MessageBox
            folder={detail.folder}
            maxFiles={MAX_MESSAGE_FILES}
            maxLength={MESSAGE_MAX}
            rows={2}
            enterSends
            filesAlone
            people={mentionable}
            placeholder={reading ? `Write as ${myName} (${myRole.toLowerCase() || "supervisor"})...` : "Write a message"}
            extra={<VoiceButton conversationId={detail.id} folder={detail.folder} onError={setVoiceError} />}
            hint={() =>
              parentMode
                ? `${serviceName || "The service"}'s coordinators can also read this chat. For something urgent, call your educator.`
                : detail.kind === "group"
                  ? "Type @ to mention someone."
                  : "Enter sends, Shift+Enter makes a new line."
            }
            buttons={[
              {
                label: "Send",
                primary: true,
                onClick: async (s) => {
                  const r = await sendMessage({ conversationId: detail.id, body: s.text, files: s.files, mentions: s.mentions });
                  if (!r.error) onChanged?.();
                  return r.error ?? null;
                },
              },
            ]}
          />
        </div>
      </div>

      {infoOpen && (
        <ChatInfo detail={detail} myId={myId} people={people} serviceName={serviceName} dates={dates} onClose={() => setInfoOpen(false)} />
      )}

      <Modal open={editing !== null} onClose={() => setEditing(null)} title="Edit the message">
        <div className="space-y-3">
          <textarea value={editText} onChange={(e) => setEditText(e.target.value)} maxLength={MESSAGE_MAX} rows={5} className={textareaClass} />
          {detail.kind === "parent" && <p className="text-xs text-nq-ink3">Everyone sees it was edited. The service keeps what it said before.</p>}
          <FormError message={error} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button type="button" disabled={pending} onClick={() => editing && run(() => editMessage(editing.id, editText), () => { setEditing(null); onChanged?.(); })}>
              Save
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={deleting !== null} onClose={() => setDeleting(null)} title="Delete the message">
        <p className="text-sm">
          {detail.kind === "parent"
            ? 'Everyone in the chat will see "Message deleted". The service keeps the original.'
            : 'Everyone in the chat will see "Message deleted". Its files are deleted too.'}
        </p>
        <div className="mt-3">
          <FormError message={error} />
        </div>
        <div className="mt-3 flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => setDeleting(null)}>
            Cancel
          </Button>
          <Button type="button" disabled={pending} onClick={() => deleting && run(() => deleteMessage(detail.id, deleting.id), () => { setDeleting(null); onChanged?.(); })}>
            Delete
          </Button>
        </div>
      </Modal>
    </div>
  );
}

