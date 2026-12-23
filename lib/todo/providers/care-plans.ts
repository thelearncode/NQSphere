import "server-only";
import { formatDate } from "@/lib/date-format";
import { builtPlanKinds, type PlanKind } from "@/lib/care-plans/kinds";
import { nextPendingStep, nextStepText, pendingFor, roleOfAccess, STEP_ACTIONS, stepsLeft } from "@/lib/care-plans/model";
import { childrenNeedingPlan, NOT_SET_UP, readPlanChildren, readPlans, type CarePlan } from "@/lib/care-plans/read";
import { rulesFor } from "@/lib/care-plans/rules-read";
import type { ChildListRow } from "@/lib/children/read";
import { fullName } from "@/lib/children/types";
import type { TodoContext, TodoProvider } from "@/lib/todo/provider";
import { dutiesOff } from "@/lib/team/duties";
import type { TodoItem } from "@/lib/todo/types";

// To do of the plans of the child (docs/base-medical-condition.md, NQSphere; Irene, 16/12/2026): ONE provider for the
// four plans, one line for each pending thing and for whoever has to do it. Calculated now, never stored. Always red: a
// plan the child needs is never "soon" (Irene, 22/12/2026); grey only what waits for somebody else.
//   - The parent: the part to fill in, the plan to sign, the Medication form to sign.
//   - The educator: parts to finish, the plan to send or sign, the medicine to receive, a review that is due.
//   - The coordinator: the same for the plans she prepares, her signature as the service, children with no plan.

/** The lines of the To do of one person for the plans she has to act on, as she has them (her role is already set in the plans). */
async function itemsFor(
  kind: PlanKind,
  ctx: TodoContext,
  plans: CarePlan[],
  children: ChildListRow[],
  // In the file of an educator (Follow-up) what is pending of a plan is shown, not grey: it is what the service follows up.
  followUp = false,
  // A coordinator who is not responsible for this kind of work (her file, "Responsible for"; Irene, 21/12/2026): what
  // reaches her only because she coordinates (access "edit") is left out of her To do. She still sees it in Follow-up.
  skipCoordinator = false,
): Promise<TodoItem[]> {
  const { user, today, timeZone } = ctx;
  const day = (d: string) => formatDate(d, user.profile.dateFormat, timeZone);
  const items: TodoItem[] = [];
  for (const p of plans) {
    const role = roleOfAccess(p.access);
    if (!role || (role === "parent" && !p.isParent)) continue;
    if (skipCoordinator && role === "service") continue;
    const first = p.childName.split(" ")[0];
    // Parent Requirements is for one educator, even if the child has two.
    if (kind.acknowledgement && role === "educator" && p.educatorId && p.educatorId !== user.id) continue;
    // Finishing and sending a plan, or answering the parent who returned it, is a to do of the coordinator who started it
    // (Irene, 21/12/2026). For the other coordinators and the Service Admin a plan pending is Follow-up of the service: it
    // shows in the file of the educator, not in their To do. Approving, signing and deciding are theirs whoever started it.
    const startedByMe = p.createdByName === user.profile.fullName;
    const own = pendingFor(role, p).filter((x) => !(role === "service" && !startedByMe && ["send", "returned", "waiting"].includes(x.key)));
    // While a plan is not closed, the educator of the child and her coordinators always see it (Irene, 21/12/2026: "es parte
    // de su plan"), even when the next step is somebody else's: a grey line that asks nothing. It counts in the menu and
    // the bell for the educator and for the coordinator who started it (Irene, 22/12/2026: a plan not completed shows its
    // number in the menu), not for the other coordinators. If the next step is theirs, its own line is enough.
    const left = stepsLeft(p.steps);
    const next = nextStepText(p.steps);
    const step = nextPendingStep(p.steps);
    const mine = step ? own.some((x) => (STEP_ACTIONS[step.key] ?? []).includes(x.key)) : false;
    if (role !== "parent" && !kind.acknowledgement && p.status !== "archived" && left > 0 && next && !mine) {
      // The child is marked as needing this plan and none is in force yet (not a copy of a signed one): red for the educator
      // and every coordinator until it is signed (Irene, 23/12/2026).
      const uncovered = p.status !== "signed" && !p.replacesId && children.some((c) => c.id === p.childId && c.needs.some((n) => n.need === kind.need));
      items.push({
        id: `care-plans:${p.id}:summary:${role}`,
        urgency: followUp || uncovered ? "red" : "info",
        title: uncovered
          ? `${p.childName} needs a ${kind.noun.toLowerCase()}: not signed yet`
          : `${first} · ${p.title}: not completed · ${left} step${left === 1 ? "" : "s"} left`,
        detail: next,
        action: "Open",
        href: `${kind.href}/${p.id}`,
        count: followUp || uncovered || role === "educator" || startedByMe ? undefined : 0,
      });
    }
    for (const pending of own) {
      // What Medication already says in red is not said again here.
      const replacedBy =
        pending.key === "med_received"
          ? p.medication.flatMap((m) => [`medication:receive:${m.id}`])
          : pending.key === "med_signed"
            ? p.medication.flatMap((m) => [`medication:signature:${m.id}`, `medication:sign:${m.id}`])
            : undefined;
      items.push({
        id: `care-plans:${p.id}:${pending.key}:${role}`,
        // A plan the child needs is always urgent (Irene, 22/12/2026).
        urgency: "red",
        replacedBy,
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
    if (skipCoordinator && p.access === "edit") continue;
    for (const f of p.frame.sections.flatMap((x) => x.fields)) {
      const v = p.answers[f.key];
      if (f.type !== "date" || !f.expires || typeof v !== "string" || !v) continue;
      const left = Math.round((Date.parse(v) - Date.parse(today)) / 86_400_000);
      if (left > 30) continue;
      items.push({
        id: `care-plans:${p.id}:expires:${f.key}`,
        urgency: "red",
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
    if (skipCoordinator && c.access === "edit") continue;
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
}

function planTodo(kind: PlanKind): TodoProvider {
  return {
    key: `care-plans-${kind.key}`,
    entryKey: kind.entryKey,
    // For her coordinator (Follow-up; Irene, 21/12/2026): the plans of the children she cares for, as she would see them.
    forPerson: {
      how: "own",
      async load(ctx, person) {
        let data;
        try {
          data = await Promise.all([readPlans(ctx.user, kind), readPlanChildren(ctx.user)]);
        } catch (error) {
          if (error instanceof Error && error.message === NOT_SET_UP) return [];
          throw error;
        }
        const [all, kids] = data;
        const hers = all
          .filter((p) => p.educatorIds.includes(person.id))
          .map((p) => ({ ...p, access: "view" as const, isParent: false, notMySignature: Boolean(kind.confidential && p.educatorId && p.educatorId !== person.id) }));
        const herKids = kids
          .filter((c) => c.care.some((x) => x.educatorId === person.id && (!x.endsOn || x.endsOn >= ctx.today)))
          .map((c) => ({ ...c, access: "view" as const }));
        return itemsFor(kind, ctx, hers, herKids, true);
      },
    },
    async load(ctx) {
      let data;
      try {
        data = await Promise.all([readPlans(ctx.user, kind), readPlanChildren(ctx.user)]);
      } catch (error) {
        // Before the database update the rest of To do still works.
        if (error instanceof Error && error.message === NOT_SET_UP) return [];
        throw error;
      }
      // Only for who works as a coordinator in this mode (a Service Admin who is not one is not filtered).
      const off = ctx.user.roleCodes.includes("COORDINATOR") ? await dutiesOff(ctx.user.id) : null;
      return itemsFor(kind, ctx, data[0], data[1], false, off?.has(kind.key) ?? false);
    },
  };
}

export const carePlansTodos: TodoProvider[] = builtPlanKinds().map(planTodo);
