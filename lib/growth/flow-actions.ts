"use server";

import { refresh } from "next/cache";
import { AUTH } from "@/lib/auth/codes";
import { getCurrentUser, hasAuth, requireAuth } from "@/lib/auth/current-user";
import { createAdminClient } from "@/lib/supabase/admin";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { checkServiceValues, checkSteps, DEFAULT_FLOW } from "@/lib/growth/flow";
import { UUID } from "@/lib/growth/types";

// The flow of the Growth Plan of a service (table growth_flows; docs/base-growth-plan.md, point 3). Two people write in it,
// each their own columns:
//   - the steps: only who manages the services (Irene), from Platform > Services > the service > Edit flow;
//   - how often a check-in is due and the message to the parents: the service itself, with the wheel of People > Growth
//     Plans (Irene, 08/12/2026).
// Written with the service key after checking the code: the table has no write policy for anybody.

export async function saveGrowthFlow(serviceId: string, raw: unknown): Promise<ActionResult> {
  const me = await requireAuth(AUTH.PLATFORM_SERVICES_MANAGE);
  if (!UUID.test(serviceId)) return fail("Service not found.");
  const checked = checkSteps(raw);
  if (!checked.ok) return fail(checked.error);
  const { error } = await createAdminClient().from("growth_flows").upsert({
    service_id: serviceId,
    steps: checked.steps,
    updated_by: me.id,
    updated_at: new Date().toISOString(),
  });
  if (error) return fail(`Could not save the flow: ${error.message}`);
  refresh();
  return ok("Flow saved.");
}

/** Back to the usual steps. What the service decided stays. */
export async function resetGrowthFlow(serviceId: string): Promise<ActionResult> {
  const me = await requireAuth(AUTH.PLATFORM_SERVICES_MANAGE);
  if (!UUID.test(serviceId)) return fail("Service not found.");
  const { error } = await createAdminClient()
    .from("growth_flows")
    .update({ steps: DEFAULT_FLOW.steps, updated_by: me.id, updated_at: new Date().toISOString() })
    .eq("service_id", serviceId);
  if (error) return fail(`Could not reset the flow: ${error.message}`);
  refresh();
  return ok("The service uses the usual flow again.");
}

/** The values of the service of the person logged in: the service is never taken from what the screen sends. */
export async function saveGrowthSettings(raw: unknown): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!me?.service || !hasAuth(me, AUTH.PEOPLE_GROWTH_PLANS_MANAGE)) return fail("Not allowed.");
  const checked = checkServiceValues(raw);
  if (!checked.ok) return fail(checked.error);
  const db = createAdminClient();
  // The first time there is no row: it is made with the usual steps, and an existing one is left as it is.
  const { error: rowError } = await db
    .from("growth_flows")
    .upsert({ service_id: me.service.id, steps: DEFAULT_FLOW.steps }, { ignoreDuplicates: true });
  if (rowError) return fail(`Could not save the settings: ${rowError.message}`);
  const { error } = await db
    .from("growth_flows")
    .update({
      check_in_months: checked.values.checkInMonths,
      family_message: checked.values.familyMessage,
      updated_by: me.id,
      updated_at: new Date().toISOString(),
    })
    .eq("service_id", me.service.id);
  if (error) return fail(`Could not save the settings: ${error.message}`);
  refresh();
  return ok("Saved.");
}
