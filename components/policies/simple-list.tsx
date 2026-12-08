"use client";

import { useRouter } from "next/navigation";
import { Panel, Pill } from "@/components/app-shell/page-parts";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";

// A list of policy lines prepared on the server ("To review", the opening pages): pressing a line opens it.

export type SimpleCell = { value: string | number | null; text?: string; tone?: "ok" | "warn" | "bad" | "accent" | "neutral"; strong?: boolean };

export function SimpleList({
  id,
  columns,
  rows,
  noun,
  empty,
}: {
  id: string;
  columns: ListColumn[];
  rows: { id: string; href: string; cells: Record<string, SimpleCell> }[];
  noun: [string, string];
  empty: string;
}) {
  const router = useRouter();
  const list: ListRow[] = rows.map((r) => ({
    id: r.id,
    onClick: () => router.push(r.href),
    cells: Object.fromEntries(
      Object.entries(r.cells).map(([key, c]) => {
        const text = c.text ?? (c.value === null ? "" : String(c.value));
        const show = c.tone ? <Pill tone={c.tone}>{text}</Pill> : c.strong ? <span className="font-medium">{text}</span> : text;
        return [key, { value: c.value, show }];
      }),
    ),
  }));
  return (
    <Panel className="px-0 py-0">
      <DataList id={id} columns={columns} rows={list} noun={noun} empty={empty} />
    </Panel>
  );
}
