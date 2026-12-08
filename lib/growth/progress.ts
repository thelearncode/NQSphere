import type { Goal } from "@/lib/growth/types";

// How far the plan is (docs/base-growth-plan.md, "Seguimiento de acciones en los check-ins y velocímetro"; Irene, 06/12/2026):
// the actions done out of all the actions of the plan. Not counted: the suggestions not answered yet, the declined ones and
// the ones of a dropped goal. Every action weighs the same. Pure data: the screens and the print use it.

export type Progress = { done: number; total: number; percent: number };

const counted = (g: Goal) => g.status !== "dropped";

export function progressOf(goals: Goal[]): Progress {
  const actions = goals
    .filter(counted)
    .flatMap((g) => g.actions.filter((a) => a.status !== "suggested" && a.status !== "declined"));
  const done = actions.filter((a) => a.status === "done").length;
  return { done, total: actions.length, percent: actions.length ? Math.round((done / actions.length) * 100) : 0 };
}

/** The same count for one goal. */
export function goalProgress(goal: Goal): Progress {
  return progressOf([goal]);
}
