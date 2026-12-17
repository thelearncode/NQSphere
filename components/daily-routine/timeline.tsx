"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { Panel, SectionLabel } from "@/components/app-shell/page-parts";
import { tones } from "@/components/daily-routine/icons";
import { EntryRow, SectionBadge } from "@/components/daily-routine/parts";
import { detailsText, newestFirst, type Entry, type MealNames, type RoutineSection } from "@/lib/daily-routine/model";
import type { Answers } from "@/lib/forms/types";

// What the parent reads (docs/base-daily-routine.md, NQSphere 10/12/2026; mockup #parent): the day of her child, newest
// first, with a tag per section to see only one. "Edited" when the educator changed an entry.

export function ParentTimeline({
  entries,
  sections,
  details,
  meals,
  planned,
}: {
  entries: Entry[];
  sections: RoutineSection[];
  details: Record<string, Answers>;
  meals: MealNames;
  planned: Record<string, string>;
}) {
  const [only, setOnly] = useState<string | null>(null);
  const byKey = new Map(sections.map((s) => [s.key, s]));
  const used = sections.filter((s) => entries.some((e) => e.section === s.key));
  const shown = [...entries].filter((e) => !only || e.section === only).sort(newestFirst);
  const daySections = sections.filter((s) => s.how === "day" && detailsText(s, details[s.key]));
  return (
    <div className={cn("grid content-start gap-4", daySections.length > 0 && "lg:grid-cols-[1fr_300px]")}>
      <div>
        {used.length > 1 && (
          <div className="mb-3 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setOnly(null)}
              className={cn("rounded-full border px-3 py-1 text-[13px]", !only ? "border-nq-ink bg-nq-ink text-white" : "border-nq-line bg-white hover:bg-nq-page")}
            >
              All
            </button>
            {used.map((s) => {
              const t = tones(s.colour);
              const on = only === s.key;
              return (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => setOnly(on ? null : s.key)}
                  className="inline-flex items-center gap-1.5 rounded-full border bg-white px-3 py-1 text-[13px]"
                  style={on ? { background: t.bg, color: t.fg, borderColor: t.fg } : undefined}
                >
                  <SectionBadge section={s} size="sm" />
                  {s.short}
                </button>
              );
            })}
          </div>
        )}
        {shown.length === 0 ? (
          <Panel>
            <p className="text-[13px] text-nq-ink3">Nothing written for this day.</p>
          </Panel>
        ) : (
          <ul className="space-y-1.5">
            {shown.map((e) => (
              <EntryRow key={e.id} entry={e} section={byKey.get(e.section)} meals={meals} planned={planned} />
            ))}
          </ul>
        )}
      </div>
      {daySections.length > 0 && (
        <div>
          <SectionLabel label="The day" />
          <Panel className="space-y-2">
            {daySections.map((s) => (
              <p key={s.key} className="flex items-start gap-2 text-sm">
                <SectionBadge section={s} size="sm" />
                <span className="text-nq-ink2">{detailsText(s, details[s.key])}</span>
              </p>
            ))}
          </Panel>
        </div>
      )}
    </div>
  );
}
