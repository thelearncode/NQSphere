"use client";

import { cn } from "@/lib/utils";
import { Pill } from "@/components/app-shell/page-parts";
import {
  PRIORITY_LABEL,
  PRIORITY_TONE,
  STATUS_TONE,
  statusText,
  type HdAccess,
  type HdPriority,
  type HdStatus,
} from "@/lib/helpdesk/types";

// Small pieces of the Helpdesk screens (docs/base-helpdesk.md, mockup docs/mockups/nqsphere-helpdesk.html).

export function StatusPill({ status, access, requesterName }: { status: HdStatus; access: HdAccess; requesterName: string }) {
  return <Pill tone={STATUS_TONE[status]}>{statusText(status, access, requesterName)}</Pill>;
}

export function PriorityPill({ priority }: { priority: HdPriority }) {
  if (priority === "normal") return <span className="text-[13px] text-nq-ink2">Normal</span>;
  return <Pill tone={PRIORITY_TONE[priority]}>{PRIORITY_LABEL[priority]}</Pill>;
}

/** The small selector of the views (To handle / All / I asked; Open / Resolved): buttons, the list stays loaded. */
export function Segmented<K extends string>({
  options,
  value,
  onChange,
}: {
  options: { key: K; label: string; count?: number }[];
  value: K;
  onChange: (key: K) => void;
}) {
  return (
    <span className="inline-flex gap-0.5 rounded-[9px] border border-nq-line2 bg-white p-0.5">
      {options.map((o) => (
        <button
          key={o.key}
          type="button"
          aria-pressed={o.key === value}
          onClick={() => onChange(o.key)}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-[7px] px-3.5 py-[5px] text-[13px]",
            o.key === value ? "bg-nq-ink text-white" : "text-nq-ink2 hover:bg-nq-page",
          )}
        >
          {o.label}
          {o.count !== undefined && o.count > 0 && <span className="text-[11px] opacity-75">{o.count}</span>}
        </button>
      ))}
    </span>
  );
}

/** The blue dot of a ticket with something new for the person. */
export function NewDot({ on }: { on: boolean }) {
  return (
    <span
      className={cn("inline-block size-2 shrink-0 rounded-full", on ? "bg-nq-acc" : "bg-transparent")}
      aria-label={on ? "New" : undefined}
    />
  );
}
