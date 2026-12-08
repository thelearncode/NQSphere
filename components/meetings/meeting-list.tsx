"use client";

import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { Panel, Pill } from "@/components/app-shell/page-parts";
import { DataList, type ListRow } from "@/components/list/data-list";
import { BASE_PATH } from "@/lib/meetings/types";

// Agendas and minutes. The search box also looks inside them.

export type MeetingRow = {
  id: string;
  date: string;
  dateText: string;
  title: string;
  kind: string;
  status: { label: string; tone: "ok" | "warn" | "accent" };
  decisions: number;
  open: number;
  confidential: boolean;
  /** The words of its agenda and minutes. */
  also: string;
};

export function MeetingList({ rows }: { rows: MeetingRow[] }) {
  const router = useRouter();
  const list: ListRow[] = rows.map((r) => ({
    id: r.id,
    onClick: () => router.push(`${BASE_PATH}/meetings/${r.id}`),
    cells: {
      date: { value: r.date, show: <span className="whitespace-nowrap">{r.dateText}</span> },
      title: {
        value: r.title,
        also: r.also,
        show: (
          <span className="font-medium">
            {r.confidential && <Lock className="mr-1.5 inline size-3.5 text-nq-ink3" strokeWidth={1.75} aria-label="Confidential" />}
            {r.title}
          </span>
        ),
      },
      kind: { value: r.kind },
      status: { value: r.status.label, show: <Pill tone={r.status.tone}>{r.status.label}</Pill> },
      decisions: { value: r.decisions },
      open: { value: r.open },
    },
  }));
  return (
    <Panel className="px-0 py-0">
      <DataList
        id="meetings"
        noun={["meeting", "meetings"]}
        empty="No meetings yet."
        columns={[
          { key: "date", label: "Date", type: "date" },
          { key: "title", label: "Meeting" },
          { key: "kind", label: "Type" },
          { key: "status", label: "Status" },
          { key: "decisions", label: "Decisions", type: "number" },
          { key: "open", label: "Open actions", type: "number" },
        ]}
        rows={list}
      />
    </Panel>
  );
}
