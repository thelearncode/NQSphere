import "server-only";
import type { CalendarSource } from "@/lib/calendar/source";
import type { CalendarItem } from "@/lib/calendar/types";
import { builtPlanKinds, type PlanKind } from "@/lib/care-plans/kinds";
import { NOT_SET_UP, readPlans } from "@/lib/care-plans/read";

// The dates of the plans of the child in the calendar (docs/base-medical-condition.md, NQSphere; Irene, 16/12/2026): the
// day the plan is reviewed (12 months after it starts) and every date question that expires (the doctor's action plan).
// One source for every kind of plan. Archived plans give nothing.

function planDates(kind: PlanKind): CalendarSource {
  return {
    key: `care-plans-${kind.key}`,
    entryKey: kind.entryKey,
    async load({ user }) {
      let plans;
      try {
        plans = await readPlans(user, kind);
      } catch (error) {
        // Before the database update the rest of the calendar still works.
        if (error instanceof Error && error.message === NOT_SET_UP) return [];
        throw error;
      }
      return plans.flatMap((p): CalendarItem[] => {
        if (p.status === "archived" || (p.access === "parent" && !p.isParent)) return [];
        const first = p.childName.split(" ")[0];
        const items: CalendarItem[] = [];
        if (p.reviewOn) {
          items.push({
            id: `care-plan-review:${p.id}`,
            kind: "due",
            date: p.reviewOn,
            title: `${first}: ${kind.noun.toLowerCase()} ${kind.dateWord ?? "review"}`,
            detail: p.title,
            from: kind.label,
            action: "Open",
            href: `${kind.href}/${p.id}`,
          });
        }
        for (const f of p.frame.sections.flatMap((s) => s.fields)) {
          const v = p.answers[f.key];
          if (f.type !== "date" || !f.expires || typeof v !== "string" || !v) continue;
          items.push({
            id: `care-plan-date:${p.id}:${f.key}`,
            kind: "due",
            date: v,
            title: `${first}: ${f.label.toLowerCase()}`,
            detail: p.title,
            from: kind.label,
            action: "Open",
            href: `${kind.href}/${p.id}`,
          });
        }
        return items;
      });
    },
  };
}

export const carePlanDates: CalendarSource[] = builtPlanKinds().map(planDates);
