"use client";

import { DAYS } from "@/lib/children/types";

// The days of care of a child: small letters in the list, buttons to choose them in a window. Saturday and Sunday only
// show when they are used (family day care can work weekends, most don't).

/** M T W T F, the days of care in colour. */
export function DaysShort({ days, title }: { days: string[]; title?: string }) {
  const week = DAYS.filter((d) => (d.key !== "sat" && d.key !== "sun") || days.includes(d.key));
  return (
    <span className="inline-flex gap-0.5 whitespace-nowrap" title={title || undefined}>
      {week.map((d) => (
        <span
          key={d.key}
          className={`flex size-5 items-center justify-center rounded text-[11px] ${
            days.includes(d.key) ? "bg-nq-accbg font-medium text-nq-acc" : "text-nq-ink3"
          }`}
        >
          {d.short}
        </span>
      ))}
    </span>
  );
}

/** Mon to Sun, to tick. */
export function DaysPicker({ id, value, onChange }: { id?: string; value: string[]; onChange: (days: string[]) => void }) {
  return (
    <div id={id} className="flex flex-wrap gap-1.5">
      {DAYS.map((d) => {
        const on = value.includes(d.key);
        return (
          <button
            key={d.key}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? value.filter((x) => x !== d.key) : [...value, d.key])}
            className={`rounded-full border px-3 py-1 text-sm ${
              on ? "border-nq-acc bg-nq-accbg text-nq-acc" : "border-nq-line bg-white text-nq-ink2 hover:bg-nq-page"
            }`}
          >
            {d.label}
          </button>
        );
      })}
    </div>
  );
}
