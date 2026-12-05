"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CodeGroup } from "@/lib/auth/catalogue";
import { Pill } from "@/components/app-shell/page-parts";

/**
 * The codes of the catalogue as boxes to tick, by block of the menu (lib/auth/catalogue.ts). Each block says how many
 * are ticked and can be opened, closed, or ticked all at once.
 */
export function CodeChecklist({
  groups,
  selected,
  onChange,
  disabled,
  locked = [],
}: {
  groups: CodeGroup[];
  selected: ReadonlySet<string>;
  onChange: (next: Set<string>) => void;
  disabled?: boolean;
  /** Codes that can't be unticked (shown ticked and greyed). */
  locked?: string[];
}) {
  const [closed, setClosed] = useState<Set<string>>(new Set());

  const set = (codes: string[], on: boolean) => {
    const next = new Set(selected);
    for (const c of codes) {
      if (on) next.add(c);
      else if (!locked.includes(c)) next.delete(c);
    }
    onChange(next);
  };

  const toggleOpen = (key: string) => {
    const next = new Set(closed);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setClosed(next);
  };

  return (
    <div className="divide-y divide-nq-line">
      {groups.map((g) => {
        const codes = g.codes.map((c) => c.code);
        const count = codes.filter((c) => selected.has(c)).length;
        const isOpen = !closed.has(g.key);
        return (
          <section key={g.key} className="py-3 first:pt-0 last:pb-0">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => toggleOpen(g.key)}
                aria-expanded={isOpen}
                className="flex flex-1 items-center gap-2 text-left text-sm font-medium"
              >
                <ChevronDown
                  className={cn("size-4 text-nq-ink3 transition-transform", !isOpen && "-rotate-90")}
                  strokeWidth={1.75}
                />
                {g.label}
                <span className="text-xs font-normal text-nq-ink3">
                  {count} of {codes.length}
                </span>
              </button>
              {!disabled && (
                <span className="flex gap-2 text-xs">
                  <button type="button" onClick={() => set(codes, true)} className="text-nq-acc hover:underline">
                    All
                  </button>
                  <button type="button" onClick={() => set(codes, false)} className="text-nq-acc hover:underline">
                    None
                  </button>
                </span>
              )}
            </div>
            {isOpen && (
              <div className="mt-2 grid gap-x-6 gap-y-1 pl-6 sm:grid-cols-2">
                {g.codes.map((c) => {
                  const isLocked = locked.includes(c.code);
                  return (
                    <label
                      key={c.code}
                      className={cn(
                        "flex items-start gap-2.5 rounded-md px-2 py-1.5 hover:bg-nq-page",
                        (disabled || isLocked) && "cursor-default hover:bg-transparent",
                      )}
                    >
                      <input
                        type="checkbox"
                        className="mt-0.5 size-4 accent-[#185FA5]"
                        checked={selected.has(c.code)}
                        disabled={disabled || isLocked}
                        onChange={(e) => set([c.code], e.target.checked)}
                      />
                      <span className="min-w-0">
                        {/* Written exactly as in the exceptions of a person: one concept, one name (Irene, 05/12/2026). */}
                        <span className="block text-sm">
                          {c.label} ({c.code})
                        </span>
                        {c.moduleCode && c.moduleCode !== "basic" && <Pill>{c.moduleCode}</Pill>}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
