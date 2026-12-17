import "server-only";
import { removeOrderPhotos } from "@/lib/care-plans/court-order-server";
import { builtPlanKinds } from "@/lib/care-plans/kinds";
import { isMissing } from "@/lib/care-plans/read";
import { createClient } from "@/lib/supabase/server";

// Taking the check off the child's file ("Documents it needs") archives the open plans of that kind, with the same
// reason (docs/base-individual-support.md; Irene, 16/12/2026). Only the kinds that say so (kinds.ts, archivesWithNeed).

/** null = done (or nothing to do); otherwise why a plan could not be archived, and the check must stay. */
export async function archivePlansOfNeed(childId: string, need: string, reason: string, byName: string): Promise<string | null> {
  const kinds = builtPlanKinds().filter((k) => k.archivesWithNeed && k.need === need);
  if (kinds.length === 0) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("care_plans")
    .select("id, kind, service_id")
    .eq("child_id", childId)
    .in("kind", kinds.map((k) => k.key))
    .neq("status", "archived");
  // Before the database update there are no plans.
  if (error) return isMissing(error) ? null : error.message;
  for (const plan of data as { id: string; kind: string; service_id: string }[]) {
    const archived = await supabase.rpc("care_plan_archive", { p_plan: plan.id, p_reason: reason.slice(0, 300), p_name: byName });
    if (archived.error) return archived.error.message;
    if (kinds.find((k) => k.key === plan.kind)?.confidential) await removeOrderPhotos(plan.id, plan.service_id);
  }
  return null;
}
