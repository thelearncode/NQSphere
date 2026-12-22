"use client";

import { cn } from "@/lib/utils";

// THE selector of views of the app (Active / Archived, Open / Resolved, Month / Week...). There is no other one: see
// docs/base-diseno.md "Selector de vistas" (Irene, 22/12/2026). Its height is the one of the search field and of the
// buttons of the same row (36px). For views that are pages or a query of the address: SegmentedLinks.

export const SEGMENTED_BOX = "inline-flex h-9 shrink-0 overflow-hidden rounded-lg border border-nq-line2 bg-white text-[13px]";
export const segmentedOption = (on: boolean) =>
  cn("inline-flex h-full items-center gap-1.5 whitespace-nowrap px-3.5", on ? "bg-nq-ink text-white" : "text-nq-ink2 hover:bg-nq-hover");

export function Segmented<K extends string>({
  options,
  value,
  onChange,
}: {
  options: { key: K; label: string; count?: number; icon?: React.ReactNode }[];
  value: K;
  onChange: (key: K) => void;
}) {
  return (
    <span className={SEGMENTED_BOX} role="group">
      {options.map((o) => (
        <button key={o.key} type="button" aria-pressed={o.key === value} onClick={() => onChange(o.key)} className={segmentedOption(o.key === value)}>
          {o.icon}
          {o.label}
          {o.count !== undefined && ` (${o.count})`}
        </button>
      ))}
    </span>
  );
}
