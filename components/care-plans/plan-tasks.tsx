import Link from "next/link";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import type { PlanKind } from "@/lib/care-plans/kinds";
import { pendingFor, stepsLeft, type Pending } from "@/lib/care-plans/model";
import type { CarePlan } from "@/lib/care-plans/read";
import type { PlanSigner } from "@/lib/forms/types";

// What a person has to do on a plan: numbered, each with why and a big button (Irene, 22/12/2026: "al padre le tiene que
// quedar claro que hay dos tareas"; mockup nqsphere-parent-plans.html). One piece for every role.

export type PlanTask = { key: string; title: string; why: string; button: string; href: string; done?: boolean };

/** A new Medication form for this plan: the child, what it is for and "Only if needed" come filled. */
export const newMedicationHref = (plan: { id: string; childId: string; title: string }) =>
  `/care/medication/new?child=${plan.childId}&plan=${plan.id}&condition=${encodeURIComponent(plan.title)}&type=if_needed`;

function taskOf(kind: PlanKind, plan: CarePlan, role: PlanSigner, pending: Pending): PlanTask {
  const href = `${kind.href}/${plan.id}`;
  const first = plan.childName.split(" ")[0];
  const form = plan.medication.find((m) => !m.signed);
  const task = { key: pending.key, title: pending.text, why: "", button: "Open the plan", href };
  if (pending.key === "sign") {
    const why = role === "parent" ? "Check what we will do and sign at the end of the plan." : "Read the plan and sign at the end of it.";
    return { ...task, why, button: "Read and sign" };
  }
  if (pending.key === "med_create") {
    return { ...task, why: `${first} takes medication for this. It can't be given without this form.`, button: "Create Medication form", href: newMedicationHref(plan) };
  }
  if (pending.key === "med_signed" && form) {
    return { ...task, why: "The medicine can't be given without the signed form.", button: "Open Medication form", href: `/care/medication/${form.id}?from=plan` };
  }
  if (pending.key === "med_received" && plan.medication[0]) {
    return { ...task, why: "Record the medicine when the family brings it.", button: "Receive medication", href: `/care/medication/${plan.medication[0].id}?do=receive&from=plan` };
  }
  return task;
}

/** Her tasks on a plan, the ones already done in their place (green) while the plan is not closed. */
export function planTasks(kind: PlanKind, plan: CarePlan, role: PlanSigner, pending = pendingFor(role, plan)): PlanTask[] {
  const open = pending.map((p) => taskOf(kind, plan, role, p));
  if (plan.status === "archived" || stepsLeft(plan.steps) === 0) return open;
  const done = (key: string) => plan.steps.some((s) => s.key === key && s.state === "done");
  const href = `${kind.href}/${plan.id}`;
  if (done(`sign_${role}`)) open.unshift({ key: "signed", title: "You signed the plan", why: "", button: "Open the plan", href, done: true });
  if (role === "parent" && done("med_signed")) {
    open.push({ key: "med_done", title: "Medication form signed", why: "", button: "Open the plan", href, done: true });
  }
  return open;
}

export function PlanTasks({ tasks, title }: { tasks: PlanTask[]; title?: string }) {
  if (tasks.length === 0) return null;
  const left = tasks.filter((t) => !t.done).length;
  return (
    <div className="space-y-2">
      <p className={cn("text-[15px] font-medium", left === 0 ? "text-nq-acc" : "text-nq-bad")}>{title ?? (left === 0 ? "Nothing left for you to do" : `${left} thing${left === 1 ? "" : "s"} to do`)}</p>
      {tasks.map((t, i) => (
        <div
          key={`${t.href}:${t.key}`}
          className={cn("flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3", t.done ? "border-nq-line bg-white" : "border-2 border-nq-badfill bg-white")}
        >
          <span
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-medium text-white",
              t.done ? "bg-emerald-600" : "bg-nq-badfill",
            )}
          >
            {t.done ? <Check className="size-4" strokeWidth={2.5} aria-label="Done" /> : i + 1}
          </span>
          <div className="min-w-[180px] flex-1">
            <p className="flex flex-wrap items-center gap-2 text-[15px] font-medium">
              {t.title}
              {!t.done && <span className="rounded-full bg-nq-badbg px-2.5 py-0.5 text-xs text-nq-bad">Required · to do</span>}
            </p>
            {t.why && <p className="text-[13px] text-nq-ink2">{t.why}</p>}
          </div>
          {/* A done line has no button: the card opens the plan. Above the stretched link of the card. */}
          {!t.done && (
            <Button asChild className="relative z-10 w-full sm:w-52">
              <Link href={t.href}>{t.button}</Link>
            </Button>
          )}
        </div>
      ))}
    </div>
  );
}
