import type { AgreedGoal, Goal } from "@/lib/growth/types";

// What an agreement covers (docs/base-growth-plan.md, point 4): the goals that are in the plan (in progress or achieved; a
// draft or a dropped goal is not), with their actions at that moment. Changing or removing a goal asks for a new
// agreement with signatures; ticking actions done, adding notes or adding actions does not.

export function agreedGoalsOf(goals: Goal[]): AgreedGoal[] {
  return goals
    .filter((g) => g.status === "active" || g.status === "achieved")
    .map((g) => ({
      id: g.id,
      title: g.title,
      dueOn: g.dueOn,
      actions: g.actions
        .filter((a) => a.status === "todo" || a.status === "done" || a.status === "stuck")
        .map((a) => ({ title: a.title, dueOn: a.dueOn })),
    }));
}

/** Are the goals of the plan different from the ones agreed (a goal added, removed, renamed or with another date)? */
export function goalsChanged(current: AgreedGoal[], agreed: AgreedGoal[]): boolean {
  const key = (list: AgreedGoal[]) =>
    JSON.stringify(list.map((g) => [g.id, g.title, g.dueOn]).sort((a, b) => String(a[0]).localeCompare(String(b[0]))));
  return key(current) !== key(agreed);
}
