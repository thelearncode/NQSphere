"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AiPill } from "@/components/ai/ai-button";
import { Panel, Pill } from "@/components/app-shell/page-parts";
import { Segmented } from "@/components/app-shell/segmented";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";

// The list of policies (docs/base-policies.md): the same for every role; who manages also sees drafts, notes and the
// archived ones.

export type PolicyRow = {
  id: string;
  number: string;
  title: string;
  status: { label: string; tone: "ok" | "warn" | "bad" | "accent" | "neutral" };
  /** There is an AI review with suggestions nobody has looked at (Irene, 09/12/2026). */
  aiPending: boolean;
  version: number | null;
  /** YYYY-MM-DD. */
  date: string | null;
  dateText: string;
  notes: number;
  archived: boolean;
};

export function PolicyList({ rows, manages }: { rows: PolicyRow[]; manages: boolean }) {
  const router = useRouter();
  const [view, setView] = useState<"active" | "archived">("active");
  const archived = rows.filter((r) => r.archived).length;
  const shown = rows.filter((r) => r.archived === (view === "archived"));

  const columns: ListColumn[] = [
    { key: "number", label: "Number", className: "w-24" },
    { key: "title", label: "Title" },
    { key: "status", label: "Status" },
    ...(manages ? [{ key: "version", label: "Version", type: "number" as const }] : []),
    { key: "date", label: manages ? "Next review" : "In force from", type: "date" },
    ...(manages ? [{ key: "notes", label: "Notes", type: "number" as const }] : []),
  ];

  const list: ListRow[] = shown.map((r) => ({
    id: r.id,
    onClick: () => router.push(`/governance/policies/${r.id}`),
    cells: {
      number: { value: r.number },
      title: { value: r.title, show: <span className="font-medium">{r.title}</span> },
      status: {
        // Two values: the filter of the column finds it by either.
        value: r.aiPending ? [r.status.label, "AI review pending"] : r.status.label,
        show: (
          <span className="flex flex-wrap items-center gap-1.5">
            <Pill tone={r.status.tone}>{r.status.label}</Pill>
            {r.aiPending && <AiPill>AI review pending</AiPill>}
          </span>
        ),
      },
      version: { value: r.version, show: r.version ?? <span className="text-nq-ink3">—</span> },
      date: { value: r.date, show: r.date ? r.dateText : <span className="text-nq-ink3">—</span> },
      notes: { value: r.notes, show: r.notes ? <Pill tone="warn">{r.notes}</Pill> : null },
    },
  }));

  return (
    <Panel className="px-0 py-0">
      <DataList
        id="policies"
        noun={["policy", "policies"]}
        empty={view === "archived" ? "Nothing archived." : "No policies yet."}
        columns={columns}
        rows={list}
        actions={
          manages && (
            <Segmented
              options={[
                { key: "active", label: "Active" },
                { key: "archived", label: "Archived", count: archived },
              ]}
              value={view}
              onChange={setView}
            />
          )
        }
      />
    </Panel>
  );
}
