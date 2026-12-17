import "server-only";
import { planKind } from "@/lib/care-plans/kinds";
import { readStartPeople, type CarePlan } from "@/lib/care-plans/read";
import { removePaths } from "@/lib/files/sign";
import { rowsOf } from "@/lib/forms/table";
import { createClient } from "@/lib/supabase/server";

// What only the confidential plan (Court Order) needs on the server (docs/base-court-order.md, "NQSphere"; Irene,
// 16/12/2026): the check against the child's People, the photo that goes away when the plan is archived and who opened it.

/** The question with the photo of the person who must not collect. */
export const PHOTO_FIELD = "person_photo";
/** The question with the copies of the order: staff add and remove them also after signing (not part of what is signed). */
export const COPIES_FIELD = "order_copy";

/**
 * A confidential plan goes out only if it agrees with the child's file: the parent who gets it may see it, and everybody
 * marked "Must not collect" is named in the plan. null = fine.
 */
export async function peopleProblem(plan: CarePlan): Promise<string | null> {
  if (!planKind(plan.kind)?.confidential) return null;
  const people = await readStartPeople(plan.childId);
  const gets = people.find((p) => p.contactId === plan.parentContactId);
  if (gets && (gets.mustNotCollect || !gets.seesChild)) {
    return `${gets.name} is marked "Must not collect" and can't see this plan. ${plan.status === "draft" ? "Choose another parent in \"Gets the plan\"." : "Reopen the plan and choose another parent."}`;
  }
  const table = plan.frame.sections.flatMap((s) => s.fields).find((f) => f.table?.startWith === "must_not_collect");
  if (!table) return null;
  const named = rowsOf(plan.answers[table.key]).map((r) => (r.name ?? "").trim().toLowerCase());
  const missing = people.filter((p) => p.mustNotCollect && !named.includes(p.name.trim().toLowerCase()));
  return missing.length ? `Add to "${table.label}": ${missing.map((p) => p.name).join(", ")}.` : null;
}

const pathsOf = (value: unknown): string[] =>
  Array.isArray(value) ? value.map((f) => (f as { path?: unknown }).path).filter((p): p is string => typeof p === "string") : [];

/** After archiving: the photo of the restricted person is deleted from the storage (every version of the plan). */
export async function removeOrderPhotos(planId: string, serviceId: string): Promise<void> {
  const supabase = await createClient();
  const [plan, revisions] = await Promise.all([
    supabase.from("care_plans").select("answers").eq("id", planId).maybeSingle(),
    supabase.from("care_plan_revisions").select("answers").eq("plan_id", planId),
  ]);
  const rows = [plan.data, ...(revisions.data ?? [])] as ({ answers: Record<string, unknown> | null } | null)[];
  const paths = rows.flatMap((r) => pathsOf(r?.answers?.[PHOTO_FIELD]));
  await removePaths(`${serviceId}/`, paths);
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
