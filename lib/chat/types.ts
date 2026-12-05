import type { StoredFile } from "@/lib/files/upload";

// Chat (Communications -> Chats; docs/base-chat.md). Three kinds of conversation: direct (two people of staff), group
// (staff) and the parent chat (one per parent, with all the educators of her children; coordinators and the Service
// Admin read it and join by writing).

export type ChatKind = "direct" | "group" | "parent";

export const MESSAGE_MAX = 4000;
export const GROUP_NAME_MAX = 80;
export const MAX_MESSAGE_FILES = 5;
export const PAGE_SIZE = 60;

/** The folder of the bucket where the files of one conversation go. */
export const chatFolder = (serviceId: string, conversationId: string) => `${serviceId}/chats/${conversationId}/`;

/** Voice messages: what the browser records (Chrome webm, Safari mp4). */
export const isAudio = (type: string) => type.startsWith("audio/");

export type InboxRow = {
  id: string;
  kind: ChatKind;
  title: string;
  /** "Parent of Leo, Mia" for staff. */
  subtitle: string | null;
  lastAt: string | null;
  /** What the inbox shows of the last message ("You: ...", "Photo", "Voice message"). */
  preview: string;
  unread: number;
  mentioned: boolean;
  muted: boolean;
};

export type ChatMember = {
  id: string;
  name: string;
  role: string;
  isAdmin: boolean;
  /** Group: when she was added. Parent chat staff: the day she started with the children. */
  addedAt: string | null;
  /** Only for the educators of a parent chat (the parent sees them, Irene 06/12/2026). */
  phone: string | null;
  days: string[] | null;
  hours: string | null;
};

export type ChatFile = StoredFile & { url: string | null };

export type ChatMessage = {
  id: string;
  senderId: string | null;
  senderName: string;
  senderRole: string;
  kind: "message" | "event";
  body: string;
  files: ChatFile[];
  mentions: string[];
  at: string;
  edited: boolean;
  deleted: boolean;
};

export type ChatDetail = {
  id: string;
  kind: ChatKind;
  title: string;
  subtitle: string | null;
  name: string | null;
  parentId: string | null;
  children: string[];
  members: ChatMember[];
  muted: boolean;
  canManage: boolean;
  /** A coordinator or Service Admin reading a parent chat she oversees. */
  supervisor: boolean;
  /** For a supervisor: she has written in it (she is in the chat). */
  joined: boolean;
  /** Until when the others have read (Seen, in direct and parent chats). */
  othersReadAt: string | null;
  /** From when she reads it (a new educator: the day she started); null = all. */
  since: string | null;
  folder: string;
};

export type Conversation = {
  detail: ChatDetail;
  /** Oldest first. */
  messages: ChatMessage[];
  /** There are older messages to load. */
  more: boolean;
};

export type ChatPerson = {
  id: string;
  name: string;
  role: string;
  /** team: works with her; staff: the rest of the service; parent: a parent of the children she cares for. */
  kind: "team" | "staff" | "parent";
  children: string[];
};

export type GroupFile = ChatFile & { messageId: string; senderName: string; at: string };

export type ParentChatRow = {
  parentId: string;
  parentName: string;
  children: string[];
  educators: string;
  conversationId: string | null;
  lastAt: string | null;
  messages: number;
  joined: boolean;
};

export const DAY_LABELS: Record<string, string> = {
  mon: "Mon",
  tue: "Tue",
  wed: "Wed",
  thu: "Thu",
  fri: "Fri",
  sat: "Sat",
  sun: "Sun",
};
