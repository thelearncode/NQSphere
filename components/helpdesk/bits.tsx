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

export { Segmented } from "@/components/app-shell/segmented";

/** The blue dot of a ticket with something new for the person. */
export function NewDot({ on }: { on: boolean }) {
  return (
    <span
      className={cn("inline-block size-2 shrink-0 rounded-full", on ? "bg-nq-acc" : "bg-transparent")}
      aria-label={on ? "New" : undefined}
    />
  );
}
