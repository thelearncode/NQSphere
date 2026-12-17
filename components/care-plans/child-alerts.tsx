import Link from "next/link";
import { ClipboardList, Compass, Siren } from "lucide-react";
import { hasAuth, type CurrentUser } from "@/lib/auth/current-user";
import { builtPlanKinds, planKind } from "@/lib/care-plans/kinds";
import { quickItems } from "@/lib/care-plans/model";
import { NOT_SET_UP, readPlans, type CarePlan } from "@/lib/care-plans/read";
import { REQUIREMENT_KIND } from "@/lib/care-plans/requirement";
import { Panel } from "@/components/app-shell/page-parts";

// The quick guide of a child's plans in "What you need to know" of their file (docs/base-medical-condition.md, NQSphere;
// Irene, 16/12/2026). Nothing ticked by hand: it is the questions marked "Quick guide" in the frame of the plan.
// Court Order writes there on its own ("At pick-up"), so it is not read here. A parent requirement shows what the family
// asks for (docs/base-parent-requirements.md, point 9).

const KINDS = ["medical_condition", "support"];

export async function PlanAlerts({ childId, me, empty }: { childId: string; me: CurrentUser; empty: boolean }) {
  const kinds = builtPlanKinds().filter((k) => KINDS.includes(k.key) && hasAuth(me, k.auth));
  const requirements = await requirementsOf(childId, me);
  const found = await Promise.all(
    kinds.map(async (kind) => {
      try {
        return (await readPlans(me, kind, { childId })).map((plan) => ({ kind, plan }));
      } catch (error) {
        // Before the database update the file of the child still works.
        if (error instanceof Error && error.message === NOT_SET_UP) return [];
        throw error;
      }
    }),
  );
  const plans = found.flat().filter((x) => x.plan.status !== "archived" && quickItems(x.plan.frame, x.plan.answers).length > 0);
  if (plans.length === 0 && requirements.length === 0) {
    return empty ? <Panel className="py-3 text-sm text-nq-ink3">Nothing yet. Medical Conditions, Court Order and Parent Requirements write here when they have something.</Panel> : null;
  }
  return (
    <div className="space-y-2">
      {plans.map(({ kind, plan }) => (
        <QuickBox key={plan.id} calm={Boolean(kind.calmGuide)} href={`${kind.href}/${plan.id}`} title={plan.title} plan={plan} />
      ))}
      {requirements.map((plan) => (
        <RequirementBox key={plan.id} plan={plan} />
      ))}
    </div>
  );
}

// Red = what to do in an emergency; blue = a quick guide that is not one (Support Plans, kinds.ts calmGuide).
/** The requirements in force for a child; nothing for who can not open the menu. */
async function requirementsOf(childId: string, me: CurrentUser): Promise<CarePlan[]> {
  const kind = planKind(REQUIREMENT_KIND);
  if (!kind || !hasAuth(me, kind.auth)) return [];
  try {
    return (await readPlans(me, kind, { childId })).filter((plan) => plan.status !== "archived");
  } catch (error) {
    if (error instanceof Error && error.message === NOT_SET_UP) return [];
    throw error;
  }
}

function RequirementBox({ plan }: { plan: CarePlan }) {
  const more = typeof plan.answers.additional === "string" ? plan.answers.additional : "";
  return (
    <div className="flex items-start gap-2.5 rounded-[14px] border bg-card px-4 py-3 text-sm">
      <ClipboardList className="size-4 shrink-0 text-nq-ink3" strokeWidth={1.75} />
      <div>
        <p>
          <Link href={`/care/parent-requirements/${plan.id}`} className="font-medium text-nq-acc">
            {plan.title}
          </Link>
          <span className="ml-1.5 text-xs text-nq-ink3">parent requirement{plan.status !== "signed" && ", not signed yet"}</span>
        </p>
        {more && <p className="whitespace-pre-line">{more}</p>}
      </div>
    </div>
  );
}

function QuickBox({ href, title, plan, calm }: { href: string; title: string; plan: CarePlan; calm: boolean }) {
  const Icon = calm ? Compass : Siren;
  return (
    <div className={`flex items-start gap-2.5 rounded-[14px] border px-4 py-3 text-sm ${calm ? "border-nq-acc/30 bg-nq-accbg" : "border-nq-badbg bg-nq-badbg/60"}`}>
      <Icon className={`size-4 shrink-0 ${calm ? "text-nq-acc" : "text-nq-bad"}`} strokeWidth={1.75} />
      <div>
        <p>
          <Link href={href} className="font-medium text-nq-acc">
            {title}
          </Link>
          {plan.status !== "signed" && <span className="ml-1.5 text-xs text-nq-ink3">plan not signed yet</span>}
        </p>
        {quickItems(plan.frame, plan.answers).map((q) => (
          <p key={q.key} className="whitespace-pre-line">
            <span className="font-medium">{q.label}:</span> {q.text}
          </p>
        ))}
      </div>
    </div>
  );
}
