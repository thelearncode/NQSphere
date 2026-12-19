import "server-only";
import { formatDate } from "@/lib/date-format";
import { builtPlanKinds, type PlanKind } from "@/lib/care-plans/kinds";
import { pendingFor, roleOfAccess } from "@/lib/care-plans/model";
import { childrenNeedingPlan, NOT_SET_UP, readPlanChildren, readPlans } from "@/lib/care-plans/read";
import { rulesFor } from "@/lib/care-plans/rules-read";
import { fullName } from "@/lib/children/types";
import type { TodoProvider } from "@/lib/todo/provider";
import type { TodoItem } from "@/lib/todo/types";

// To do of the plans of the child (docs/base-medical-condition.md, NQSphere; Irene, 16/12/2026): ONE provider for the
// four plans, one line for each pending thing and for whoever has to do it. Calculated now, never stored. Red = a child
// who needs a plan and has none, and a review that is overdue.
//   - The parent: the part to fill in, the plan to sign, the Medication form to sign.
//   - The educator: parts to finish, the plan to send or sign, the medicine to receive, a review that is due.
//   - The coordinator: the same for the plans she prepares, her signature as the service, children with no plan.

function planTodo(kind: PlanKind): TodoProvider {
  return {
    key: `care-plans-${kind.key}`,
    entryKey: kind.entryKey,
    async load({ user, today, timeZone }) {
      let data;
      try {
        data = await Promise.all([readPlans(user, kind), readPlanChildren(user)]);
      } catch (error) {
        // Before the database update the rest of To do still works.
        if (error instanceof Error && error.message === NOT_SET_UP) return [];
        throw error;
      }
      const [plans, children] = data;
      const day = (d: string) => formatDate(d, user.profile.dateFormat, timeZone);
      const items: TodoItem[] = [];
      for (const p of plans) {
        const role = roleOfAccess(p.access);
        if (!role || (role === "parent" && !p.isParent)) continue;
        const first = p.childName.split(" ")[0];
        // Parent Requirements is for one educator, even if the child has two.
        if (kind.acknowledgement && role === "educator" && p.educatorId && p.educatorId !== user.id) continue;
        for (const pending of pendingFor(role, p)) {
          const overdue = pending.key === "renewal" && p.reviewOn !== null && p.reviewOn < today;
          items.push({
            id: `care-plans:${p.id}:${pending.key}:${role}`,
            urgency: overdue ? "red" : "orange",
            title: `${pending.text} · ${first}`,
            detail: `${p.title}${pending.key === "waiting" ? ` · with ${(p.steps.some((s) => s.key === "sign_parent" && s.state === "now") ? p.parentName : p.educatorName) ?? "them"}` : ""}${pending.key === "renewal" && p.reviewOn ? ` · ${kind.dateWord ?? "review"} ${day(p.reviewOn)}` : ""}`,
            action: pending.key === "sign" ? "Sign" : pending.key === "send" ? "Send" : "Open",
            href: `${kind.href}/${p.id}`,
            due: pending.key === "renewal" ? (p.reviewOn ?? undefined) : undefined,
          });
        }
      }
      // A date of the plan that expires (the doctor's plan, "Renew this plan on"): from 30 days before, for the staff.
      for (const p of plans) {
        if (p.status === "archived" || p.access === "parent" || p.access === "care") continue;
        for (const f of p.frame.sections.flatMap((x) => x.fields)) {
          const v = p.answers[f.key];
          if (f.type !== "date" || !f.expires || typeof v !== "string" || !v) continue;
          const left = Math.round((Date.parse(v) - Date.parse(today)) / 86_400_000);
          if (left > 30) continue;
          items.push({
            id: `care-plans:${p.id}:expires:${f.key}`,
            urgency: left < 0 ? "red" : "orange",
            title: `${f.label} · ${p.childName.split(" ")[0]}`,
            detail: `${p.title} · ${left < 0 ? "expired" : "expires"} ${day(v)}`,
            action: "Open",
            href: `${kind.href}/${p.id}`,
            due: v,
          });
        }
      }
      // A child who needs a plan and has none: for who can start it (the coordinator and the educator of the child).
      const educatorStarts = (await rulesFor(kind, user.service?.id ?? "")).educatorStarts;
      for (const c of await childrenNeedingPlan(kind, children, plans)) {
        // Where the service says only the coordinator starts it (Plan rules; Court Order at first), the educator is told so
        // they can ask.
        const starts = educatorStarts || c.access === "edit";
        items.push({
          id: `care-plans:${kind.key}:missing:${c.id}`,
          urgency: "red",
          title: `${fullName(c)} needs a ${kind.noun.toLowerCase()} and has none`,
          detail: starts ? "Start the plan" : "Ask your coordinator to start it",
          action: starts ? "Start" : "Open",
          href: `${kind.href}?child=${c.id}`,
        });
      }
      return items;
    },
  };
}

export const carePlansTodos: TodoProvider[] = builtPlanKinds().map(planTodo);
