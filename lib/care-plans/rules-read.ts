import { createAdminClient } from "@/lib/supabase/admin";
import type { PlanKind } from "@/lib/care-plans/kinds";
import { defaultRules, type PlanRules } from "@/lib/care-plans/rules";
import { frameFor, isMissing } from "@/lib/care-plans/read";
import type { FormContent } from "@/lib/forms/types";

// The rules a service saved (table care_plan_rules). Read with the key of the server, after the caller checked who the
// person is and which service it is: the table has Row Level Security and no policy, so nobody reads it from the browser.
// Without the table (the SQL is not run yet) or without a row, the defaults of the kind apply.

type Row = {
  kind: string;
  educator_starts: boolean;
  needs_approval: boolean;
  sign_parent: boolean;
  sign_educator: boolean;
  sign_service: boolean;
};

export async function readStoredRules(serviceId: string): Promise<Map<string, PlanRules>> {
  const stored = new Map<string, PlanRules>();
  if (!serviceId) return stored;
  const { data, error } = await createAdminClient()
    .from("care_plan_rules")
    .select("kind, educator_starts, needs_approval, sign_parent, sign_educator, sign_service")
    .eq("service_id", serviceId);
  if (error) {
    if (isMissing(error)) return stored;
    throw new Error(`Could not read the plan rules: ${error.message}`);
  }
  for (const r of (data ?? []) as Row[]) {
    stored.set(r.kind, {
      educatorStarts: r.educator_starts,
      needsApproval: r.needs_approval,
      sign: { parent: r.sign_parent, educator: r.sign_educator, service: r.sign_service },
    });
  }
  return stored;
}

/** The rules of one kind in a service: what it saved, else the defaults. */
export async function rulesFor(kind: PlanKind, serviceId: string, frame?: FormContent): Promise<PlanRules> {
  const stored = (await readStoredRules(serviceId)).get(kind.key);
  if (stored) return stored;
  return defaultRules(kind, frame ?? (await frameFor(kind, serviceId)));
}
