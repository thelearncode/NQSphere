import Link from "next/link";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth, type CurrentUser } from "@/lib/auth/current-user";
import { planKind } from "@/lib/care-plans/kinds";
import { quickItems } from "@/lib/care-plans/model";
import { NOT_SET_UP, readPlans } from "@/lib/care-plans/read";
import { Panel, SectionLabel } from "@/components/app-shell/page-parts";
import { LevelBall } from "@/components/care-plans/plan-list";

// "Medical needs today" on Home (docs/base-medical-condition.md, NQSphere): for who cares for the children (the
// educator, the assistant, the relief), the ones with a medical condition who are here today and what to know.

export async function MedicalToday({ me }: { me: CurrentUser }) {
  const kind = planKind("medical_condition");
  if (!kind || !hasAuth(me, AUTH.CARE_MEDICAL_CONDITIONS)) return null;
  let plans;
  try {
    plans = await readPlans(me, kind);
  } catch (error) {
    if (error instanceof Error && error.message === NOT_SET_UP) return null;
    throw error;
  }
  const here = plans.filter((p) => p.status !== "archived" && p.hereToday && (p.access === "view" || p.access === "care"));
  if (here.length === 0) return null;
  return (
    <div className="mt-6">
      <SectionLabel label="Medical needs today" />
      <Panel className="py-1">
        {here.map((p) => (
          <div key={p.id} className="border-t border-nq-line py-3 text-[13px] first:border-t-0">
            <p className="flex flex-wrap items-center gap-2">
              <Link href={`${kind.href}/${p.id}`} className="text-sm font-medium">
                {p.childName}
              </Link>
              <span className="text-nq-ink2">{p.title}</span>
              <LevelBall level={p.level} />
            </p>
            {quickItems(p.frame, p.answers).map((q) => (
              <p key={q.key} className="whitespace-pre-line">
                <span className="font-medium">{q.label}:</span> {q.text}
              </p>
            ))}
          </div>
        ))}
      </Panel>
    </div>
  );
}
