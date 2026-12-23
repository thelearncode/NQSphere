import "server-only";
import { planKind } from "@/lib/care-plans/kinds";
import { readStartPeople, type CarePlan } from "@/lib/care-plans/read";
import { removePaths } from "@/lib/files/sign";
import { rowsOf } from "@/lib/forms/table";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

// What only the confidential plan (Court Order) needs on the server (docs/base-court-order.md, "NQSphere"; Irene,
// 16/12/2026): the check against the child's People, the photo that goes away only when a plan is deleted and who opened it.

/** The question with the photo of the person who must not collect. */
export const PHOTO_FIELD = "person_photo";
/**
 * The question with the copies of the order: staff add and remove them also while it waits for signatures (not part of what
 * is signed). Once everybody signed, nothing changes: a new copy of the plan is made (Irene, 23/12/2026).
 */
export const COPIES_FIELD = "order_copy";

/**
 * A confidential plan goes out only if it agrees with the child's file: everybody marked "Must not collect" is named in
 * the plan. null = fine.
 */
export async function peopleProblem(plan: CarePlan): Promise<string | null> {
  if (!planKind(plan.kind)?.confidential) return null;
  const people = await readStartPeople(plan.childId);
  const table = plan.frame.sections.flatMap((s) => s.fields).find((f) => f.table?.startWith === "must_not_collect");
  if (!table) return null;
  const named = rowsOf(plan.answers[table.key]).map((r) => (r.name ?? "").trim().toLowerCase());
  const missing = people.filter((p) => p.mustNotCollect && !named.includes(p.name.trim().toLowerCase()));
  return missing.length ? `Add to "${table.label}": ${missing.map((p) => p.name).join(", ")}.` : null;
}

const pathsOf = (value: unknown): string[] =>
  Array.isArray(value) ? value.map((f) => (f as { path?: unknown }).path).filter((p): p is string => typeof p === "string") : [];

/**
 * The photo of the restricted person (every version of the plan), read before the plan changes: it answers the function
 * that deletes it from the storage, to call only once the plan was deleted. An archived plan stays whole: its photo is kept
 * (Irene, 23/12/2026). A copy of a plan uses the same file: it stays while any other plan shows it.
 */
export async function orderPhotos(planId: string, serviceId: string): Promise<() => Promise<void>> {
  const supabase = await createClient();
  const [plan, revisions] = await Promise.all([
    supabase.from("care_plans").select("answers").eq("id", planId).maybeSingle(),
    supabase.from("care_plan_revisions").select("answers").eq("plan_id", planId),
  ]);
  const rows = [plan.data, ...(revisions.data ?? [])] as ({ answers: Record<string, unknown> | null } | null)[];
  const paths = rows.flatMap((r) => pathsOf(r?.answers?.[PHOTO_FIELD]));
  return async () => {
    if (paths.length === 0) return;
    // The service key: every plan of the service counts, whoever is asking.
    const { data, error } = await createAdminClient()
      .from("care_plans")
      .select("answers")
      .eq("service_id", serviceId)
      .eq("kind", "court_order")
      .neq("id", planId);
    // Not knowing who else uses it, the file stays.
    if (error) return;
    const used = new Set((data as { answers: Record<string, unknown> | null }[]).flatMap((r) => pathsOf(r.answers?.[PHOTO_FIELD])));
    await removePaths(`${serviceId}/`, paths.filter((p) => !used.has(p)));
  };
}

export type OpenedRow = { id: string; at: string; byName: string; role: string; what: string };

/** Who opened the plan or its "At pick-up" box: only the coordinator and the Service Admin read it (the database says so). */
export async function readOpened(planId: string): Promise<OpenedRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("care_plan_views")
    .select("id, at, by_name, role, what")
    .eq("plan_id", planId)
    .order("at", { ascending: false })
    .limit(200);
  // Before the database update there is no table: nothing to show.
  if (error) return [];
  return (data as { id: string; at: string; by_name: string; role: string; what: string }[]).map((r) => ({
    id: r.id,
    at: r.at,
    byName: r.by_name,
    role: r.role,
    what: r.what,
  }));
}
