"use server";

import { refresh } from "next/cache";
import { AUTH } from "@/lib/auth/codes";
import { getCurrentUser, hasAuth, timeZoneOf } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { removePaths } from "@/lib/files/sign";
import type { StoredFile } from "@/lib/files/upload";
import { myRoleCodes, readConversation, readFiles, readMessages } from "@/lib/chat/read";
import {
  chatFolder,
  GROUP_NAME_MAX,
  MAX_MESSAGE_FILES,
  MESSAGE_MAX,
  type ChatMessage,
  type Conversation,
  type GroupFile,
} from "@/lib/chat/types";
import type { DateFormat } from "@/lib/date-format";

// Changing Chat (docs/base-chat.md). The database decides (public.chat_* functions, SQL of 06/12/2026): these checks
// only give a clear message first. The screen hears new messages by Realtime and reloads (router.refresh).

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function me() {
  const user = await getCurrentUser();
  if (!user?.service || !user.profile || !hasAuth(user, AUTH.COMMUNICATION_CHATS)) return null;
  return user;
}

const ids = (list: unknown): string[] =>
  Array.isArray(list) ? [...new Set(list.filter((x): x is string => typeof x === "string" && UUID.test(x)))].slice(0, 200) : [];

/** The database says why in its own words ("You cannot write in this chat."); anything else stays generic. */
const why = (message: string, fallback: string) => (/^[A-Z][^\n]{3,120}\.$/.test(message) ? message : fallback);

export async function sendMessage(input: {
  conversationId: string;
  body: string;
  files: StoredFile[];
  mentions: string[];
}): Promise<ActionResult> {
  const user = await me();
  if (!user?.service || !UUID.test(input.conversationId)) return fail("Not allowed.");
  const body = String(input.body ?? "").trim();
  if (body.length > MESSAGE_MAX) return fail(`The message is too long (at most ${MESSAGE_MAX} characters).`);
  const folder = chatFolder(user.service.id, input.conversationId);
  const files = Array.isArray(input.files) ? input.files : [];
  if (files.length > MAX_MESSAGE_FILES) return fail(`At most ${MAX_MESSAGE_FILES} files.`);
  for (const f of files) if (typeof f?.path !== "string" || !f.path.startsWith(folder) || f.path.includes("..")) return fail("A file is not right.");
  if (!body && !files.length) return fail("Write something.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("chat_send", {
    p_conversation: input.conversationId,
    p_body: body,
    p_files: files.map((f) => ({ path: f.path, name: String(f.name).slice(0, 200), size: Number(f.size) || 0, type: String(f.type).slice(0, 100) })),
    p_mentions: ids(input.mentions),
  });
  if (error) return fail(why(error.message, "The message could not be sent."));
  refresh();
  return ok("Sent.");
}

export async function editMessage(messageId: string, body: string): Promise<ActionResult> {
  const user = await me();
  if (!user || !UUID.test(messageId)) return fail("Not allowed.");
  const text = String(body ?? "").trim();
  if (text.length > MESSAGE_MAX) return fail(`The message is too long (at most ${MESSAGE_MAX} characters).`);
  const supabase = await createClient();
  const { error } = await supabase.rpc("chat_edit", { p_message: messageId, p_body: text });
  if (error) return fail(why(error.message, "The message could not be changed."));
  refresh();
  return ok("Changed.");
}

export async function deleteMessage(conversationId: string, messageId: string): Promise<ActionResult> {
  const user = await me();
  if (!user?.service || !UUID.test(messageId) || !UUID.test(conversationId)) return fail("Not allowed.");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("chat_delete", { p_message: messageId });
  if (error) return fail(why(error.message, "The message could not be deleted."));
  // In parent chats the original is kept (the database answers no files); elsewhere its files go.
  const gone = Array.isArray(data) ? (data as StoredFile[]).map((f) => f?.path).filter((p): p is string => typeof p === "string") : [];
  await removePaths(chatFolder(user.service.id, conversationId), gone);
  refresh();
  return ok("Deleted.");
}

export type ChatPanelData = {
  conversation: Conversation;
  myId: string;
  myName: string;
  myRole: string;
  dates: { dateFormat: DateFormat; timeZone: string };
  serviceName: string;
  parentMode: boolean;
};

/** What the side chat panel of a record shows (components/chat/chat-panel.tsx): the same as the Chats screen. */
export async function loadChatPanel(conversationId: string): Promise<{ data: ChatPanelData } | { error: string }> {
  const user = await me();
  if (!user || !UUID.test(conversationId)) return { error: "Not allowed." };
  const [codes, conversation] = await Promise.all([myRoleCodes(user), readConversation(user, conversationId)]);
  if (!conversation) return { error: "The chat could not be opened." };
  const parentMode = codes.length > 0 && codes.every((x) => x === "PARENT");
  return {
    data: {
      conversation,
      myId: user.id,
      myName: user.profile!.fullName ?? "",
      myRole: parentMode ? "Parent" : hasAuth(user, AUTH.SERVICE_ALL_DATA) ? "Service Admin" : (user.roles[0] ?? ""),
      dates: { dateFormat: user.profile!.dateFormat ?? "dd/mm/yyyy", timeZone: timeZoneOf(user) },
      serviceName: user.service!.name ?? "",
      parentMode,
    },
  };
}

/** A parent's own chat with the educators (from a record that is not a plan); answers its id in `ok`. */
export async function openMyChat(): Promise<ActionResult> {
  const user = await me();
  if (!user) return fail("Not allowed.");
  return openChat({ kind: "parent", personId: user.id });
}

/** Opens a chat (creating it the first time) and answers its id in `ok`. */
export async function openChat(target: { kind: "direct" | "parent"; personId: string }): Promise<ActionResult> {
  const user = await me();
  if (!user || !UUID.test(target.personId)) return fail("Not allowed.");
  const supabase = await createClient();
  const { data, error } =
    target.kind === "direct"
      ? await supabase.rpc("chat_open_direct", { p_other: target.personId })
      : await supabase.rpc("chat_open_parent", { p_parent: target.personId });
  if (error || typeof data !== "string") return fail(why(error?.message ?? "", "The chat could not be opened."));
  return ok(data);
}

export async function createGroup(name: string, members: string[]): Promise<ActionResult> {
  const user = await me();
  if (!user) return fail("Not allowed.");
  const clean = String(name ?? "").trim();
  if (!clean || clean.length > GROUP_NAME_MAX) return fail(`Give the group a name (at most ${GROUP_NAME_MAX} characters).`);
  const people = ids(members);
  if (!people.length) return fail("Add at least one person to the group.");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("chat_create_group", { p_name: clean, p_members: people });
  if (error || typeof data !== "string") return fail(why(error?.message ?? "", "The group could not be created."));
  return ok(data);
}

export async function renameGroup(conversationId: string, name: string): Promise<ActionResult> {
  const user = await me();
  if (!user || !UUID.test(conversationId)) return fail("Not allowed.");
  const clean = String(name ?? "").trim();
  if (!clean || clean.length > GROUP_NAME_MAX) return fail(`Give the group a name (at most ${GROUP_NAME_MAX} characters).`);
  const supabase = await createClient();
  const { error } = await supabase.rpc("chat_group_rename", { p_conversation: conversationId, p_name: clean });
  if (error) return fail(why(error.message, "The group could not be renamed."));
  refresh();
  return ok("Renamed.");
}

export async function addMembers(conversationId: string, members: string[]): Promise<ActionResult> {
  const user = await me();
  if (!user || !UUID.test(conversationId)) return fail("Not allowed.");
  const people = ids(members);
  if (!people.length) return fail("Choose at least one person.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("chat_group_add", { p_conversation: conversationId, p_members: people });
  if (error) return fail(why(error.message, "The people could not be added."));
  refresh();
  return ok("Added.");
}

export async function removeMember(conversationId: string, memberId: string): Promise<ActionResult> {
  const user = await me();
  if (!user || !UUID.test(conversationId) || !UUID.test(memberId)) return fail("Not allowed.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("chat_group_remove", { p_conversation: conversationId, p_member: memberId });
  if (error) return fail(why(error.message, "The person could not be removed."));
  refresh();
  return ok("Removed.");
}

export async function leaveGroup(conversationId: string): Promise<ActionResult> {
  const user = await me();
  if (!user || !UUID.test(conversationId)) return fail("Not allowed.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("chat_leave", { p_conversation: conversationId });
  if (error) return fail(why(error.message, "You could not leave the group."));
  return ok("You left the group.");
}

export async function setMuted(conversationId: string, muted: boolean): Promise<ActionResult> {
  const user = await me();
  if (!user || !UUID.test(conversationId)) return fail("Not allowed.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("chat_mute", { p_conversation: conversationId, p_muted: Boolean(muted) });
  if (error) return fail(why(error.message, "It could not be changed."));
  refresh();
  return ok(muted ? "Muted." : "Unmuted.");
}

/** She has read the conversation up to now (the ball of the bar and the inbox change). */
export async function markRead(conversationId: string): Promise<ActionResult> {
  const user = await me();
  if (!user || !UUID.test(conversationId)) return fail("Not allowed.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("chat_mark_read", { p_conversation: conversationId });
  if (error) return fail("Could not be marked as read.");
  refresh();
  return ok("Read.");
}

/** Older messages (scrolling up). */
export async function loadOlder(
  conversationId: string,
  before: string,
): Promise<{ messages: ChatMessage[]; more: boolean } | { error: string }> {
  const user = await me();
  if (!user?.service || !UUID.test(conversationId) || Number.isNaN(Date.parse(before))) return { error: "Not allowed." };
  try {
    return await readMessages(conversationId, chatFolder(user.service.id, conversationId), before);
  } catch {
    return { error: "Could not load more messages." };
  }
}

/** The Files list of the info panel. */
export async function loadFiles(conversationId: string): Promise<{ files: GroupFile[] } | { error: string }> {
  const user = await me();
  if (!user || !UUID.test(conversationId)) return { error: "Not allowed." };
  try {
    return { files: await readFiles(user, conversationId) };
  } catch {
    return { error: "Could not load the files." };
  }
}
