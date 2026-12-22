"use client";

import { Building2, FolderOpen, HeartHandshake, LayoutGrid, Users, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

// The areas of the procedures as tabs above the list (docs/base-procedimientos.md, "Procedures por áreas"; Irene,
// 21/12/2026). One accent for all: the area is told by its name and its icon, not by a colour.

export const ALL_AREAS = "All";

const AREA_LOOK: Record<string, { icon: LucideIcon; text: string }> = {
  People: { icon: Users, text: "How the team grows and is supported." },
  Governance: { icon: Building2, text: "How the service decides and keeps its policies up to date." },
  Care: { icon: HeartHandshake, text: "What happens with the children every day: plans, medicine, routine and menus." },
};

/** The icon of an area (All, People, Governance, Care; a folder for any other). */
export function AreaIcon({ area, className }: { area: string; className?: string }) {
  const Icon = area === ALL_AREAS ? LayoutGrid : (AREA_LOOK[area]?.icon ?? FolderOpen);
  return <Icon className={className} strokeWidth={1.75} />;
}
export const areaText = (area: string): string => AREA_LOOK[area]?.text ?? "";

/** People, Governance and Care first, in that order; any other area a service wrote, after them, A to Z. */
export function sortAreas(areas: string[]): string[] {
  const known = Object.keys(AREA_LOOK);
  return [...new Set(areas)].sort((a, b) => {
    const ia = known.indexOf(a);
    const ib = known.indexOf(b);
    if (ia >= 0 || ib >= 0) return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    return a.localeCompare(b);
  });
}

export type AreaTab = { area: string; count: number; waiting: number };

export function AreaTabs({ tabs, value, onChange }: { tabs: AreaTab[]; value: string; onChange: (area: string) => void }) {
  return (
    <div className="mb-4 flex flex-wrap gap-1.5" role="tablist" aria-label="Areas">
      {tabs.map((t) => {
        const on = t.area === value;
        return (
          <button
            key={t.area}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(t.area)}
            className={cn(
              "inline-flex items-center gap-2 rounded-[10px] border px-3.5 py-2 text-sm",
              on ? "border-nq-ink bg-nq-ink font-medium text-white" : "border-nq-line2 bg-white text-nq-ink2 hover:bg-nq-page",
            )}
          >
            <AreaIcon area={t.area} className="size-4" />
            {t.area}
            <span className={cn("rounded-full px-1.5 text-[11px]", on ? "bg-white/20 text-white" : "bg-nq-page text-nq-ink2")}>{t.count}</span>
            {t.waiting > 0 && (
              <span className="rounded-full bg-nq-warnbg px-1.5 text-[11px] text-nq-warn">
                {t.waiting} {t.waiting === 1 ? "change" : "changes"} waiting
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
