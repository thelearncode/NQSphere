import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getCurrentUser } from "@/lib/auth/current-user";
import { entryByKey } from "@/lib/menu/definition";
import { canSeeEntry } from "@/lib/menu/visible";
import { createClient } from "@/lib/supabase/server";

// The numbers of the communication bar (News, Chats, Help, Ideas): what is new for the person, not To do
// (docs/base-updates.md, "Avisos"). Pieza común: each menu of Communications adds its counter here, like the To do
// providers (lib/todo/providers.ts). Only the counters of entries the person can open run.

export type CommCounts = Record<string, number>;

const COUNTERS: { entryKey: string; count: (supabase: SupabaseClient) => Promise<number> }[] = [
  // Noticeboard: updates of the last 60 days that reach her and she has not seen (public.noticeboard_unread).
  {
    entryKey: "noticeboard",
    count: async (supabase) => {
      const { data, error } = await supabase.rpc("noticeboard_unread");
      if (error) throw new Error(error.message);
      return Number(data ?? 0);
    },
  },
  // Chats: conversations with something new; a muted group only if she is mentioned (public.chat_unread,
  // docs/base-chat.md).
  {
    entryKey: "chats",
    count: async (supabase) => {
      const { data, error } = await supabase.rpc("chat_unread");
      if (error) throw new Error(error.message);
      return Number(data ?? 0);
    },
  },
  // Helpdesk: tickets with something new for her since she last opened them, not closed (public.helpdesk_unread;
  // docs/base-helpdesk.md).
  {
    entryKey: "helpdesk",
    count: async (supabase) => {
      const { data, error } = await supabase.rpc("helpdesk_unread");
      if (error) throw new Error(error.message);
      return Number(data ?? 0);
    },
  },
];

export async function getCommCounts(): Promise<CommCounts> {
  const user = await getCurrentUser();
  if (!user?.profile) return {};
  const runnable = COUNTERS.filter((c) => {
    const entry = entryByKey(c.entryKey);
    return entry && canSeeEntry(entry, user.authorizations, true);
  });
  if (!runnable.length) return {};
  const supabase = await createClient();
  const results = await Promise.allSettled(runnable.map((c) => c.count(supabase)));
  const counts: CommCounts = {};
  results.forEach((r, i) => {
    if (r.status === "fulfilled" && r.value > 0) counts[runnable[i].entryKey] = r.value;
    else if (r.status === "rejected") console.error(`Communication count "${runnable[i].entryKey}" failed:`, r.reason);
  });
  return counts;
}
