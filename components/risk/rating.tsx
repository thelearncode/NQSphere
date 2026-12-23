"use client";

import { CONSEQUENCE, LEVEL_COLOURS, LIKELIHOOD, levelOf, ratingText } from "@/lib/risk/types";
import { cn } from "@/lib/utils";

// How a rating of the 5 x 5 matrix of risk assessments is shown and chosen (lib/risk/types.ts).

export function RiskPill({ rating }: { rating: string }) {
  const level = levelOf(rating);
  if (!level) return null;
  return (
    <span
      className={cn("inline-block whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-semibold", level === "Medium" ? "text-nq-ink" : "text-white")}
      style={{ background: LEVEL_COLOURS[level] }}
      title={ratingText(rating)}
    >
      {level}
    </span>
  );
}

/** The matrix itself to choose from: click the square where likelihood and consequence meet. */
export function RatingPicker({ label, value, onChange }: { label: string; value: string; onChange: (rating: string) => void }) {
  return (
    <div>
      <p className="nq-label mb-1">
        {label}: <span className="font-normal">{ratingText(value) || "not rated"}</span>
      </p>
      <table className="border-separate border-spacing-0.5 text-[11px]">
        <thead>
          <tr>
            <th />
            {CONSEQUENCE.map((c) => (
              <th key={c.key} className="w-[76px] px-1 font-normal text-nq-ink3" title={c.hint}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[...LIKELIHOOD].reverse().map((l) => (
            <tr key={l.key}>
              <th className="pr-1.5 text-right font-normal text-nq-ink3" title={l.hint}>
                {l.label}
              </th>
              {CONSEQUENCE.map((c) => {
                const rating = `${l.key}${c.key}`;
                const level = levelOf(rating)!;
                const on = value === rating;
                return (
                  <td key={c.key}>
                    <button
                      type="button"
                      aria-pressed={on}
                      aria-label={ratingText(rating)}
                      onClick={() => onChange(rating)}
                      className={cn("h-6 w-full rounded", level === "Medium" ? "text-nq-ink" : "text-white", on ? "ring-2 ring-nq-ink ring-offset-1" : "opacity-70 hover:opacity-100")}
                      style={{ background: LEVEL_COLOURS[level] }}
                    >
                      {level}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
