import "server-only";
import type { CurrentUser } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { signPaths } from "@/lib/files/sign";
import {
  chatFolder,
  isAudio,
  PAGE_SIZE,
  type ChatDetail,
  type ChatKind,
  type ChatMember,
  type ChatMessage,
  type ChatPerson,
  type Conversation,
  type GroupFile,
  type InboxRow,
  type ParentChatRow,
} from "@/lib/chat/types";
import type { StoredFile } from "@/lib/files/upload";

// Reading Chat (docs/base-chat.md). The database decides who reads what (public.chat_* functions, SQL of 06/12/2026):
// these only turn rows into what the screen needs and sign the links of the files.

type InboxDb = {
  conversation_id: string;
  kind: ChatKind;
  title: string | null;
  subtitle: string | null;
  last_at: string | null;
  last_body: string | null;
  last_files: number | null;
  last_deleted: boolean | null;
  last_sender_name: string | null;
  last_mine: boolean | null;
  unread: number;
  mentioned: boolean;
  muted: boolean;
};

function previewOf(r: InboxDb): string {
  if (!r.last_at) return "No messages yet";
  const text = r.last_deleted
    ? "Message deleted"
    : (r.last_body ?? "").trim() || (r.last_files ? (r.last_files > 1 ? `${r.last_files} files` : "File") : "");
  if (r.last_mine) return `You: ${text}`;
  if (r.kind === "group" && r.last_sender_name) return `${r.last_sender_name.split(" ")[0]}: ${text}`;
  return text;
}

export async function readInbox(): Promise<InboxRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("chat_inbox");
  if (error) throw new Error(`Could not read the chats: ${error.message}`);
  return ((data ?? []) as InboxDb[]).map((r) => ({
    id: r.conversation_id,
    kind: r.kind,
    title: r.title ?? "Chat",
    subtitle: r.subtitle,
    lastAt: r.last_at,
    preview: previewOf(r).replace(/\s+/g, " ").slice(0, 140),
    unread: r.unread ?? 0,
    mentioned: Boolean(r.mentioned),
    muted: Boolean(r.muted),
  }));
}

type MessageDb = {
  id: string;
  sender_id: string | null;
  sender_name: string | null;
  sender_role: string | null;
  kind: "message" | "event";
  body: string;
  files: StoredFile[] | null;
  mentions: string[] | null;
  created_at: string;
  edited_at: string | null;
  deleted: boolean;
};

function cleanFiles(list: unknown): StoredFile[] {
  if (!Array.isArray(list)) return [];
  return list
    .filter((f): f is StoredFile => typeof f?.path === "string")
    .map((f) => ({ path: f.path, name: String(f.name ?? "file"), size: Number(f.size) || 0, type: String(f.type ?? "") }));
}

/** Messages of one conversation, oldest first, with their files signed. */
export async function readMessages(
  conversationId: string,
  folder: string,
  before: string | null,
): Promise<{ messages: ChatMessage[]; more: boolean }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("chat_messages_page", {
    p_conversation: conversationId,
    p_before: before,
    p_limit: PAGE_SIZE + 1,
  });
  if (error) throw new Error(`Could not read the messages: ${error.message}`);
  const rows = (data ?? []) as MessageDb[];
  const more = rows.length > PAGE_SIZE;
  const page = rows.slice(0, PAGE_SIZE).reverse();
  const files = page.map((r) => cleanFiles(r.files));
  const links = await signPaths(folder, files.flat().map((f) => f.path));
  return {
    more,
    messages: page.map((r, i) => ({
      id: r.id,
      senderId: r.sender_id,
      senderName: r.sender_name ?? "Someone",
      senderRole: r.sender_role ?? "",
      kind: r.kind,
      body: r.body,
      files: files[i].map((f) => ({ ...f, url: links[f.path] ?? null })),
      mentions: r.mentions ?? [],
      at: r.created_at,
      edited: Boolean(r.edited_at),
      deleted: r.deleted,
    })),
  };
}

type DetailDb = Omit<ChatDetail, "folder" | "members"> & {
  members: (Omit<ChatMember, "days"> & { days: unknown })[];
};

/** One conversation: what goes above and beside the messages, and its last messages. null: she cannot open it. */
export async function readConversation(me: CurrentUser, conversationId: string): Promise<Conversation | null> {
  if (!me.service) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("chat_detail", { p_conversation: conversationId });
  if (error || !data) return null;
  const d = data as DetailDb;
  const folder = chatFolder(me.service.id, d.id);
  const detail: ChatDetail = {
    ...d,
    members: (d.members ?? []).map((m) => ({
      ...m,
      days: Array.isArray(m.days) ? m.days.filter((x): x is string => typeof x === "string") : null,
      hours: typeof m.hours === "string" && m.hours.trim() ? m.hours.trim() : null,
      phone: typeof m.phone === "string" && m.phone.trim() ? m.phone.trim() : null,
    })),
    children: Array.isArray(d.children) ? d.children : [],
    folder,
  };
  const { messages, more } = await readMessages(conversationId, folder, null);
  return { detail, messages, more };
}

/** Every file of a conversation (the Files list of a group). */
export async function readFiles(me: CurrentUser, conversationId: string): Promise<GroupFile[]> {
  if (!me.service) return [];
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("chat_files", { p_conversation: conversationId });
  if (error) throw new Error(`Could not read the files: ${error.message}`);
  const rows = (data ?? []) as { message_id: string; sender_name: string | null; created_at: string; file: unknown }[];
  const files = rows.map((r) => cleanFiles([r.file])[0]).filter(Boolean);
  const links = await signPaths(chatFolder(me.service.id, conversationId), files.map((f) => f.path));
  return rows.flatMap((r) => {
    const f = cleanFiles([r.file])[0];
    if (!f || isAudio(f.type)) return [];
    return [{ ...f, url: links[f.path] ?? null, messageId: r.message_id, senderName: r.sender_name ?? "", at: r.created_at }];
  });
}

/** The people she can start a chat with. */
export async function readPeople(): Promise<ChatPerson[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("chat_people");
  if (error) throw new Error(`Could not read the people: ${error.message}`);
  return ((data ?? []) as { user_id: string; full_name: string; role_name: string | null; kind: ChatPerson["kind"]; children: string[] | null }[])
    .map((r) => ({ id: r.user_id, name: r.full_name, role: r.role_name ?? "", kind: r.kind, children: r.children ?? [] }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Parent chats: every parent the coordinator or Service Admin oversees. */
export async function readParentChats(): Promise<ParentChatRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("chat_parent_chats");
  if (error) throw new Error(`Could not read the parent chats: ${error.message}`);
  return (
    (data ?? []) as {
      parent_id: string;
      parent_name: string;
      children: string[] | null;
      educators: string | null;
      conversation_id: string | null;
      last_at: string | null;
      messages: number | null;
      joined: boolean | null;
    }[]
  ).map((r) => ({
    parentId: r.parent_id,
    parentName: r.parent_name,
    children: r.children ?? [],
    educators: r.educators ?? "",
    conversationId: r.conversation_id,
    lastAt: r.last_at,
    messages: r.messages ?? 0,
    joined: Boolean(r.joined),
  }));
}

/** The codes of her roles (a parent has the parent view; a coordinator also has Parent chats). */
export async function myRoleCodes(me: CurrentUser): Promise<string[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("user_roles").select("role_code").eq("user_id", me.id);
  if (error) throw new Error(`Could not read the roles: ${error.message}`);
  return ((data ?? []) as { role_code: string }[]).map((r) => r.role_code);
}

/** A parent goes straight to her one chat (created the first time). */
export async function openOwnParentChat(me: CurrentUser): Promise<string | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("chat_open_parent", { p_parent: me.id });
  if (error) return null;
  return typeof data === "string" ? data : null;
}
