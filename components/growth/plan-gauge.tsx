import { progressOf } from "@/lib/growth/progress";
import type { PlanView } from "@/lib/growth/types";

// The gauge next to the boxes of the steps (docs/base-growth-plan.md, "Seguimiento de acciones en los check-ins y
// velocímetro"; Irene, 06/12/2026): the actions done out of all the actions of the plan. It is an indicator of progress,
// not a mark: a plan at 100 % does not mean its goals are achieved (the goals have their own status).

const ARC = Math.PI * 68;

export function PlanGauge({ plan }: { plan: PlanView }) {
  const p = progressOf(plan.goals);
  return (
    <div
      className="flex items-center gap-3 rounded-xl border border-nq-line bg-white px-4 py-2"
      title="Actions done out of all the actions of the plan"
    >
      <svg width="104" height="64" viewBox="0 0 160 96" role="img" aria-label={`${p.percent}% of the actions done`}>
        <path
          d="M12 84 A68 68 0 0 1 148 84"
          fill="none"
          strokeWidth="12"
          strokeLinecap="round"
          className="stroke-nq-line"
        />
        <path
          d="M12 84 A68 68 0 0 1 148 84"
          fill="none"
          strokeWidth="12"
          strokeLinecap="round"
          className="stroke-nq-acc"
          strokeDasharray={`${(p.percent / 100) * ARC} ${ARC + 1}`}
        />
        <g
          style={{
            transformOrigin: "80px 84px",
            transform: `rotate(${p.percent * 1.8 - 90}deg)`,
            transition: "transform .5s",
          }}
        >
          <line x1="80" y1="84" x2="80" y2="30" strokeWidth="3" strokeLinecap="round" className="stroke-nq-ink" />
        </g>
        <circle cx="80" cy="84" r="5" className="fill-nq-ink" />
      </svg>
      <div className="whitespace-nowrap">
        <p className="text-2xl font-medium leading-none">{p.percent}%</p>
        <p className="mt-1 text-xs text-nq-ink2">
          {p.total === 0 ? "No actions yet" : `${p.done} of ${p.total} ${p.total === 1 ? "action" : "actions"} done`}
        </p>
        {plan.goalsTotal > 0 && (
          <p className="text-xs text-nq-ink3">
            {plan.goalsAchieved} of {plan.goalsTotal} {plan.goalsTotal === 1 ? "goal" : "goals"} achieved
          </p>
        )}
      </div>
    </div>
  );
}
