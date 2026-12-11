"use client";

import { useRouter } from "next/navigation";
import { AiPill } from "@/components/ai/ai-button";
import { Panel, Pill } from "@/components/app-shell/page-parts";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";

// A list of policy lines prepared on the server ("To review", the opening pages): pressing a line opens it.

type Tone = "ok" | "warn" | "bad" | "accent" | "neutral";

/** pills: several labels in one cell (the reasons of To review); "ai" is drawn as the AI ones. The filter finds each. */
export type SimpleCell = {
  value: string | number | null;
  text?: string;
  tone?: Tone;
  strong?: boolean;
  pills?: { text: string; tone: Tone | "ai" }[];
};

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
        if (c.pills) {
          return [
            key,
            {
              value: c.pills.map((p) => p.text),
              show: (
                <span className="flex flex-wrap items-center gap-1.5">
                  {c.pills.map((p) => (p.tone === "ai" ? <AiPill key={p.text}>{p.text}</AiPill> : <Pill key={p.text} tone={p.tone}>{p.text}</Pill>))}
                </span>
              ),
            },
          ];
        }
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
