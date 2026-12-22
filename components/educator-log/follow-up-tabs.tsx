"use client";

import { useState } from "react";
import Link from "next/link";
import { Camera, Lock } from "lucide-react";
import { Thumbs } from "@/components/educator-log/thumbs";
import { Button } from "@/components/ui/button";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
import { Pill } from "@/components/app-shell/page-parts";
import { openLog } from "@/components/educator-log/log-events";
import { RowActions } from "@/components/educator-log/row-actions";
import type { FollowCounts, FollowItem, FollowTab } from "@/lib/educator-log/rows";
import { cn } from "@/lib/utils";

type Tab = "all" | FollowTab;

const COLUMNS: ListColumn[] = [
  { key: "date", label: "Date", type: "date", className: "w-28 whitespace-nowrap" },
  { key: "type", label: "Type", className: "w-32" },
  { key: "what", label: "What" },
  { key: "by", label: "By" },
  { key: "visible", label: "Who sees it" },
  { key: "state", label: "State" },
  { key: "actions", label: "" },
];

/**
 * Follow-up in her file (docs/base-notas-educadora.md; Irene 20/12/2026: "Una con pestañas"): ONE list, read as four
 * tabs. The buttons open the Log panel with her already chosen. Every list of the app is DataList (docs/base-listas.md).
 */
export function FollowUpTabs({
  educatorId,
  educatorName,
  serviceId,
  items,
  counts,
  todoNotes,
  canWrite,
}: {
  educatorId: string;
  educatorName: string;
  serviceId: string;
  items: FollowItem[];
  counts: FollowCounts;
  /** Menus whose To do is hers but is not connected yet, or could not be read: said, so nothing is hidden by accident. */
  todoNotes: { notYet: string[]; failed: string[] };
  canWrite: boolean;
}) {
  const [tab, setTab] = useState<Tab>("all");
  const [showClosed, setShowClosed] = useState(false);
  // What is closed (a note that no longer applies, something clarified, a to do done) is kept, never deleted. By default
  // every tab shows only what is open and active, Everything too (Irene, 20/12/2026); the check brings the closed ones back.
  // Archived ones are hidden everywhere, Contacts too, and come back with the same check (Irene, 20/12/2026).
  const hides = true;
  const shown = items.filter((i) => (tab === "all" || i.tab === tab) && (!hides || showClosed || i.open));

  const rows: ListRow[] = shown.map((i) => ({
    id: i.id,
    className: !i.open ? "opacity-70" : undefined,
    cells: {
      date: { value: i.date, show: i.dateText, text: i.dateText },
      type: {
        value: i.kindLabel,
        show: (
          <span className="inline-flex items-center gap-1">
            {i.confidential && <Lock className="size-3.5 text-nq-bad" strokeWidth={1.75} />}
            {i.kindLabel}
            {i.source === "auto" && <span className="ml-1 rounded bg-nq-page px-1 text-[11px] text-nq-ink3">Auto</span>}
          </span>
        ),
      },
      what: {
        value: i.title,
        also: i.detail,
        text: [i.title, i.detail].filter(Boolean).join(" · "),
        show: (
          <div className="min-w-0 max-w-[460px]">
            <p className="font-medium">{i.title}</p>
            {i.detail && <p className="mt-0.5 whitespace-pre-line text-[13px] text-nq-ink2">{i.detail}</p>}
            {i.link && (
              <Link href={i.link.href} className="mt-0.5 inline-block text-[13px] text-nq-acc hover:underline">
                {i.link.label}
              </Link>
            )}
            {i.evidence && (
              <p className="mt-1 flex items-center gap-1 text-xs text-nq-ink2">
                <Camera className="size-3.5" strokeWidth={1.75} />
                {i.evidence}
              </p>
            )}
            <Thumbs files={i.photos} />
          </div>
        ),
      },
      by: { value: i.by },
      visible: { value: i.visibleTo },
      state: {
        value: i.status?.label ?? "",
        show: i.status ? <Pill tone={i.status.tone}>{i.status.label}</Pill> : null,
      },
      actions: { show: canWrite ? <RowActions item={i} serviceId={serviceId} /> : null },
    },
  }));

  const tabs: { key: Tab; label: string; count: string; tone?: "warn" | "bad" }[] = [
    { key: "all", label: "Everything", count: String(counts.all) },
    { key: "notes", label: "Notes", count: String(counts.notes + counts.situations) },
    // To clarify has its own tab (Irene, 20/12/2026): it is closed with the outcome, like a to do.
    { key: "clarify", label: "To clarify", count: `${counts.toClarify} open`, tone: counts.toClarify ? "warn" : undefined },
    { key: "contacts", label: "Contacts", count: String(counts.contacts) },
    // Her Helpdesk tickets (Irene, 21/12/2026): open by default.
    { key: "helpdesk", label: "Helpdesk", count: `${counts.helpdeskOpen} open` },
    { key: "todo", label: "To do", count: `${counts.todoOpen} open`, tone: counts.late ? "bad" : undefined },
  ];

  return (
    <div className="rounded-[14px] border border-nq-line bg-white px-5 py-4">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {canWrite && (
          <>
            <Button type="button" size="sm" variant="outline" onClick={() => openLog({ educatorId, educatorName, kind: "note" })}>
              Note
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => openLog({ educatorId, educatorName, kind: "email" })}>
              Email
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => openLog({ educatorId, educatorName, kind: "call" })}>
              Call
            </Button>
            <Button type="button" size="sm" onClick={() => openLog({ educatorId, educatorName, kind: "task" })}>
              To do for her
            </Button>
          </>
        )}
      </div>
      <div className="mb-3 flex flex-wrap gap-1 border-b border-nq-line">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={cn(
              "-mb-px flex items-center gap-1.5 border-b-2 px-3 py-2 text-[13px]",
              tab === t.key ? "border-nq-acc font-medium text-nq-ink" : "border-transparent text-nq-ink2 hover:text-nq-ink",
            )}
          >
            {t.label}
            <span className={cn("rounded-full px-1.5 text-[11px]", t.tone === "bad" ? "bg-nq-badbg text-nq-bad" : t.tone === "warn" ? "bg-nq-warnbg text-nq-warn" : "bg-nq-page text-nq-ink3")}>
              {t.count}
            </span>
          </button>
        ))}
        {hides && (
          <label className="ml-auto flex items-center gap-1.5 pb-2 text-[13px] text-nq-ink2">
            <input type="checkbox" checked={showClosed} onChange={(e) => setShowClosed(e.target.checked)} />
            {tab === "todo" ? "Show the done ones" : tab === "helpdesk" ? "Show the resolved ones" : tab === "clarify" ? "Show the clarified ones" : tab === "all" ? "Show the closed and archived ones" : tab === "contacts" ? "Show the archived ones" : "Show the ones that no longer apply or are archived"}
          </label>
        )}
      </div>
      {(tab === "todo" || tab === "all") && (todoNotes.notYet.length > 0 || todoNotes.failed.length > 0) && (
        <p className="mb-2 text-xs text-nq-ink3">
          {todoNotes.notYet.length > 0 && `Not shown here yet (they are in her own To do): ${todoNotes.notYet.join(", ")}. `}
          {todoNotes.failed.length > 0 && `Could not read: ${todoNotes.failed.join(", ")}.`}
        </p>
      )}
      <DataList
        id={`follow-up-${tab}`}
        columns={COLUMNS}
        rows={rows}
        noun={["entry", "entries"]}
        empty={
          tab === "todo"
            ? "Nothing to do for her right now."
            : tab === "helpdesk"
              ? "She has no open tickets."
              : tab === "clarify"
              ? "Nothing to clarify with her."
              : tab === "notes"
                ? "No notes yet."
              : tab === "contacts"
                ? "No contacts yet."
                : "Nothing yet. Use the buttons above or the Log button at the top."
        }
      />
    </div>
  );
}
