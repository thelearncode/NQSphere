"use client";

import { cn } from "@/lib/utils";

// Two or three views of the same list, as joined buttons (Helpdesk; Growth Plans: Open | Closed).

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
