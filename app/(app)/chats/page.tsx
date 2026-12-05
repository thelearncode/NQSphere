import { Suspense } from "react";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth, requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { PageLoading } from "@/components/app-shell/page-parts";
import { ChatsTitle } from "@/components/chat/chats-title";
import { ChatScreen } from "@/components/chat/chat-screen";
import { myRoleCodes, openOwnParentChat, readConversation, readInbox, readPeople } from "@/lib/chat/read";

// Communications -> Chats (docs/base-chat.md). Staff: the inbox and the open chat (?c=<id>). A parent: only her chat,
// with all the educators of her children. Coordinators and the Service Admin also have Parent chats (/chats/parents).

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function ChatsPage({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const me = await requireAuth(AUTH.COMMUNICATION_CHATS);
  const { c } = await searchParams;
  const dates = { dateFormat: me.profile?.dateFormat ?? "dd/mm/yyyy", timeZone: timeZoneOf(me) } as const;
  const codes = await myRoleCodes(me);
  const parentMode = codes.length > 0 && codes.every((x) => x === "PARENT");
  const oversees = hasAuth(me, AUTH.COMMUNICATION_CHATS_PARENTS) && (hasAuth(me, AUTH.SERVICE_ALL_DATA) || codes.includes("COORDINATOR"));
  const myRole = hasAuth(me, AUTH.SERVICE_ALL_DATA) ? "Service Admin" : (me.roles[0] ?? "");

  if (parentMode) {
    const id = await openOwnParentChat(me);
    const conversation = id ? await readConversation(me, id) : null;
    return (
      <ChatScreen
        inbox={[]}
        conversation={conversation}
        myId={me.id}
        myName={me.profile?.fullName ?? ""}
        myRole="Parent"
        dates={dates}
        people={[]}
        serviceName={me.service?.name ?? ""}
        parentMode
        header={<ChatsTitle title="Chat" oversees={false} />}
      />
    );
  }

  const openId = typeof c === "string" && UUID.test(c) ? c : null;
  const [inbox, people, conversation] = await Promise.all([
    readInbox(),
    readPeople(),
    openId ? readConversation(me, openId) : Promise.resolve(null),
  ]);
  return (
    <ChatScreen
      inbox={inbox}
      conversation={conversation}
      myId={me.id}
      myName={me.profile?.fullName ?? ""}
      myRole={myRole}
      dates={dates}
      people={people}
      serviceName={me.service?.name ?? ""}
      parentMode={false}
      header={<ChatsTitle oversees={oversees} />}
    />
  );
}

export default function Page({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <ChatsPage searchParams={searchParams} />
    </Suspense>
  );
}
