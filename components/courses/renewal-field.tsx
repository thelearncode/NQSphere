"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { selectClass } from "@/components/app-shell/form-parts";

// A period in months or years, kept in months. Empty: never.

export function RenewalField({
  id,
  initial,
  onChange,
  onDone,
}: {
  id: string;
  initial: number | null;
  onChange?: (months: number | null) => void;
  /** On leaving the field: for the screens that save at once. */
  onDone?: (months: number | null) => void;
}) {
  const inYears = !initial || initial % 12 === 0;
  const [every, setEvery] = useState(initial ? String(inYears ? initial / 12 : initial) : "");
  const [unit, setUnit] = useState(inYears ? "years" : "months");
  const monthsOf = (text: string, in_: string) => {
    const number = Math.round(Number(text));
    return number > 0 ? Math.min(120, number * (in_ === "years" ? 12 : 1)) : null;
  };
  return (
    <div className="flex gap-2">
      <Input
        id={id}
        type="number"
        min={1}
        max={unit === "years" ? 10 : 120}
        placeholder="Never"
        value={every}
        onChange={(e) => {
          setEvery(e.target.value);
          onChange?.(monthsOf(e.target.value, unit));
        }}
        onBlur={() => onDone?.(monthsOf(every, unit))}
      />
      <select
        aria-label="Months or years"
        className={selectClass}
        value={unit}
        onChange={(e) => {
          setUnit(e.target.value);
          onChange?.(monthsOf(every, e.target.value));
          onDone?.(monthsOf(every, e.target.value));
        }}
      >
        <option value="months">Months</option>
        <option value="years">Years</option>
      </select>
    </div>
  );
}
