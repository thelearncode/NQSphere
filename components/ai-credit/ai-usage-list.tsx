"use client";

import { useState } from "react";
import { Panel, Pill } from "@/components/app-shell/page-parts";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
import type { AiUse } from "@/lib/ai-credit/usage";

// Platform → AI usage: one row per use, red when it loses money, and the totals of the rows shown (so filtering Date by
// a month gives that month, to check against the Anthropic console).

const COLUMNS: ListColumn[] = [
  { key: "day", label: "Date", type: "date" },
  { key: "person", label: "Person" },
  { key: "service", label: "Service" },
  { key: "what", label: "What" },
  { key: "charged", label: "Charged", type: "number", align: "right" },
  { key: "gst", label: "GST", type: "number", align: "right" },
  { key: "cost", label: "Anthropic", type: "number", align: "right" },
  { key: "left", label: "Left over", type: "number", align: "right" },
  { key: "result", label: "Result" },
  { key: "note", label: "Note" },
];

/** "A$1.38", "−A$0.41", "—" when not known. */
const money = (cents: number | null) => (cents === null ? "—" : `${cents <= -0.5 ? "−" : ""}A$${(Math.abs(cents) / 100).toFixed(2)}`);
const dollars = (cents: number | null) => (cents === null ? null : Math.round(cents) / 100);

export function AiUsageList({ uses }: { uses: AiUse[] }) {
  const [shown, setShown] = useState<string[] | null>(null);
  const inView = new Set(shown ?? uses.map((u) => u.id));
  // The ones not finished are not money charged or spent yet.
  const counted = uses.filter((u) => inView.has(u.id) && u.leftCents !== null);
  const sum = (of: (u: AiUse) => number) => counted.reduce((total, u) => total + of(u), 0);
  const left = sum((u) => u.leftCents ?? 0);
  const totals = [
    ["Charged to people", money(sum((u) => u.chargedCents))],
    ["GST in it", money(sum((u) => u.gstCents))],
    ["Anthropic charged you", money(sum((u) => u.costCents ?? 0))],
    ["Left over", money(left)],
  ];

  const rows: ListRow[] = uses.map((u) => {
    const cell = (cents: number | null) => ({ value: dollars(cents), show: money(cents), text: money(cents) });
    return {
      id: u.id,
      className: u.result === "Loses money" ? "bg-nq-badbg text-nq-bad hover:bg-nq-badbg" : undefined,
      cells: {
        day: { value: u.day, show: u.when, text: u.when },
        person: { value: u.person },
        service: { value: u.service },
        what: { value: u.what },
        charged: cell(u.chargedCents),
        gst: cell(u.gstCents),
        cost: cell(u.costCents),
        left: cell(u.leftCents),
        result: { value: u.result, show: u.result === "Loses money" ? <Pill tone="bad">{u.result}</Pill> : u.result },
        note: { value: u.note },
      },
    };
  });

  return (
    <>
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        {totals.map(([label, value], i) => (
          <Panel key={label}>
            <p className="text-[13px] text-nq-ink3">{label}</p>
            <p className={`text-xl font-medium ${i === 3 && left < -0.5 ? "text-nq-bad" : ""}`}>{value}</p>
          </Panel>
        ))}
      </div>
      <DataList
        id="ai-usage"
        columns={COLUMNS}
        rows={rows}
        empty="Nobody has used the AI yet."
        noun={["use", "uses"]}
        onShown={setShown}
        output={{ title: "AI usage", fileName: "ai-usage" }}
      />
    </>
  );
}
