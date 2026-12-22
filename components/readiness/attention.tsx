"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Attention } from "@/lib/readiness/types";

// "Needs attention": three short lists, one line per person or child (docs/base-readiness.md). The full list of each
// thing is behind its tile.

const SHOWN = 8;
const TABS = [
  { key: "gap", label: "Gaps", badge: "bg-nq-badbg text-nq-bad" },
  { key: "soon", label: "Expiring", badge: "bg-nq-warnbg text-nq-warn" },
  { key: "progress", label: "In progress", badge: "bg-nq-accbg text-nq-acc" },
] as const;

export function AttentionPanel({ attention }: { attention: Attention }) {
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("gap");
  const items = attention[tab];
  return (
    <div className="overflow-hidden rounded-[14px] border border-nq-line bg-white">
      <p className="flex items-center gap-2 px-4 pt-3 text-[13px] font-medium">
        <Bell className="size-4" strokeWidth={1.75} />
        Needs attention
      </p>
      <div className="flex gap-0.5 border-b border-nq-line px-3 pt-2" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              "-mb-px inline-flex items-center gap-1.5 border-b-2 px-2.5 py-1.5 text-[12.5px]",
              tab === t.key ? "border-nq-ink font-medium text-nq-ink" : "border-transparent text-nq-ink2",
            )}
          >
            {t.label}
            <span className={cn("rounded-full px-1.5 text-[11px]", t.badge)}>{attention[t.key].length}</span>
          </button>
        ))}
      </div>
      {items.length === 0 ? (
        <p className="px-4 py-5 text-center text-[13px] text-nq-ink3">Nothing here.</p>
      ) : (
        <ul>
          {items.slice(0, SHOWN).map((i) => (
            <li key={i.id} className="flex items-center gap-2 border-b border-nq-line px-4 py-2 last:border-b-0">
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-medium">{i.subject}</p>
                <p className="truncate text-xs text-nq-ink3">{i.text}</p>
              </div>
              <Link href={i.href} className="whitespace-nowrap text-[12.5px] text-nq-acc hover:underline">
                Open
              </Link>
            </li>
          ))}
        </ul>
      )}
      {items.length > SHOWN && (
        <p className="border-t border-nq-line px-4 py-2 text-xs text-nq-ink3">
          {items.length - SHOWN} more: open the tile of each thing to see them all.
        </p>
      )}
    </div>
  );
}
