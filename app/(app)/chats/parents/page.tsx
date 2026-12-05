import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth, requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { PageLoading } from "@/components/app-shell/page-parts";
import { ChatsTitle } from "@/components/chat/chats-title";
import { ParentChats } from "@/components/chat/parent-chats";
import { myRoleCodes, readParentChats } from "@/lib/chat/read";

// Chats -> Parent chats (docs/base-chat.md, point 5): for coordinators and the Service Admin. The database decides who
// sees which parent (public.chat_parent_chats).

async function ParentChatsPage() {
  const me = await requireAuth(AUTH.COMMUNICATION_CHATS);
  const codes = await myRoleCodes(me);
  if (!hasAuth(me, AUTH.COMMUNICATION_CHATS_PARENTS) || !(hasAuth(me, AUTH.SERVICE_ALL_DATA) || codes.includes("COORDINATOR"))) notFound();
  const rows = await readParentChats();
  const dates = { dateFormat: me.profile?.dateFormat ?? "dd/mm/yyyy", timeZone: timeZoneOf(me) } as const;
  return (
    <div>
      <ChatsTitle oversees />
      <p className="mt-1 text-sm text-nq-ink3">The chats of the parents of the children your educators care for. Reading does not join you; writing does.</p>
      <div className="mt-4">
        <ParentChats rows={rows} dates={dates} />
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <ParentChatsPage />
    </Suspense>
  );
}
