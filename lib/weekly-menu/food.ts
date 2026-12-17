import "server-only";
import { createClient } from "@/lib/supabase/server";
import { childrenOfEducator } from "@/lib/children/of-educator";

// "Food needs of your children" above the menu of the educator (docs/base-weekly-menu.md, Opción): read from the plans
// of the children she cares for, never written here. Medical Conditions plans (all but asthma and epilepsy: better one
// too many than one missing) and Parent Requirements of type Food. The menu text is not checked against them.

export type FoodNeed = { id: string; child: string; text: string; href: string };

const NOT_FOOD = ["asthma", "epilepsy"];

type PlanRow = { id: string; kind: string; child_id: string; title: string | null; template_key: string | null; answers: unknown };

/** null = they could not be read (the screen says so: silence would look like "no needs"). */
export async function readFoodNeeds(educatorId: string, today: string): Promise<FoodNeed[] | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("care_plans")
    .select("id, kind, child_id, title, template_key, answers")
    .in("kind", ["medical_condition", "parent_requirement"])
    .neq("status", "archived");
  // Without the plans in the database there is nothing to tell.
  if (error) return error.code === "42P01" || error.code === "PGRST205" ? [] : null;
  const found = (data as PlanRow[]).flatMap((r) => {
    const answers = (r.answers ?? {}) as Record<string, unknown>;
    if (r.kind === "medical_condition") {
      if (NOT_FOOD.includes(r.template_key ?? "") || !r.title?.trim()) return [];
      return [{ ...r, text: r.title.trim(), href: `/care/medical-conditions/${r.id}` }];
    }
    const text = typeof answers.requirement === "string" ? answers.requirement.trim() : "";
    if (answers.requirement_type !== "food" || !text) return [];
    return [{ ...r, text, href: `/care/parent-requirements?child=${r.child_id}` }];
  });
  if (found.length === 0) return [];
  try {
    const hers = await childrenOfEducator(found.map((r) => r.child_id), educatorId, today);
    if (hers.size === 0) return [];
    const children = await supabase.from("children").select("id, first_name").in("id", [...hers]);
    if (children.error) return null;
    const names = new Map((children.data ?? []).map((c) => [c.id as string, c.first_name as string]));
    const needs = new Map<string, FoodNeed>();
    for (const r of found) {
      const child = names.get(r.child_id);
      // The same need twice (a renewal on its way) is said once.
      if (child) needs.set(`${r.child_id}:${r.text.toLowerCase()}`, { id: r.id, child, text: r.text, href: r.href });
    }
    return [...needs.values()].sort((a, b) => a.child.localeCompare(b.child) || a.text.localeCompare(b.text));
  } catch {
    return null;
  }
}
