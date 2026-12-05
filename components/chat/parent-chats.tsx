"use client";

import { useRouter } from "next/navigation";
import { FormError } from "@/components/app-shell/form-parts";
import { Pill } from "@/components/app-shell/page-parts";
import { useAction } from "@/components/app-shell/use-action";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
import { formatDate, type DateFormat } from "@/lib/date-format";
import { openChat } from "@/lib/chat/actions";
import type { ParentChatRow } from "@/lib/chat/types";

// Parent chats (boceto #coordinator): every parent the coordinator or Service Admin oversees, with or without
// messages. Opening one reads it; writing in it joins it (docs/base-chat.md, point 5). The parents know it: their
// chat says the coordinators can read it.

const COLUMNS: ListColumn[] = [
  { key: "parent", label: "Parent" },
  { key: "children", label: "Children" },
  { key: "educators", label: "Educators" },
  { key: "last", label: "Last message", type: "date" },
  { key: "messages", label: "Messages", type: "number", align: "right" },
  { key: "you", label: "You" },
];

const dayOf = (iso: string, timeZone: string) => new Intl.DateTimeFormat("en-CA", { timeZone }).format(new Date(iso));

export function ParentChats({ rows, dates }: { rows: ParentChatRow[]; dates: { dateFormat: DateFormat; timeZone: string } }) {
  const router = useRouter();
  const { error, run } = useAction();
  const open = (r: ParentChatRow) => {
    if (r.conversationId) router.push(`/chats?c=${r.conversationId}`);
    else run(() => openChat({ kind: "parent", personId: r.parentId }), (id) => router.push(`/chats?c=${id}`));
  };

  const list: ListRow[] = rows.map((r) => ({
    id: r.parentId,
    onClick: () => open(r),
    cells: {
      parent: { value: r.parentName },
      children: { value: r.children, show: r.children.join(", ") },
      educators: { value: r.educators },
      last: r.lastAt
        ? { value: dayOf(r.lastAt, dates.timeZone), show: formatDate(r.lastAt, dates.dateFormat, dates.timeZone), text: formatDate(r.lastAt, dates.dateFormat, dates.timeZone) }
        : { value: null, show: <span className="text-nq-ink3">No messages</span> },
      messages: { value: r.messages },
      you: r.joined ? { value: "In the chat", show: <Pill tone="ok">In the chat</Pill> } : { value: "Reading", show: <Pill>Reading</Pill> },
    },
  }));

  return (
    <div className="space-y-3">
      <FormError message={error} />
      <DataList
        id="parents"
        columns={COLUMNS}
        rows={list}
        empty="No parents yet: they appear when their children have an educator you coordinate."
        noun={["parent", "parents"]}
        output={{ title: "Parent chats", fileName: "parent-chats" }}
      />
    </div>
  );
}
