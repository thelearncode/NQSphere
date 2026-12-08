import "server-only";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { DEFAULT_FLOW, readFlow, type Flow } from "@/lib/growth/flow";

// The flow of a service (table growth_flows; one row per service). Without a row, the usual flow. A person of the service
// reads their own with the session (RLS); Irene, who has no service, reads one from the screen that edits it
// (platform side, after checking her code), with the service key.

/** The flow of the service of the person logged in. */
export async function readFlowOf(serviceId: string): Promise<Flow> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("growth_flows")
    .select("steps, check_in_months, family_message")
    .eq("service_id", serviceId)
    .maybeSingle();
  if (error) throw new Error(`Could not read the flow: ${error.message}`);
  return data
    ? readFlow({ steps: data.steps, checkInMonths: data.check_in_months, familyMessage: data.family_message })
    : DEFAULT_FLOW;
}

/** For the platform screen: the flow of any service, and whether its steps are its own. Only after checking PLATFORM.SERVICES.MANAGE. */
export async function readFlowForPlatform(serviceId: string): Promise<{ flow: Flow; own: boolean }> {
  const { data, error } = await createAdminClient()
    .from("growth_flows")
    .select("steps, check_in_months, family_message")
    .eq("service_id", serviceId)
    .maybeSingle();
  if (error) throw new Error(`Could not read the flow: ${error.message}`);
  const flow = data
    ? readFlow({ steps: data.steps, checkInMonths: data.check_in_months, familyMessage: data.family_message })
    : DEFAULT_FLOW;
  // A row can exist only for the values of the service: its steps are then the usual ones.
  return { flow, own: JSON.stringify(flow.steps) !== JSON.stringify(DEFAULT_FLOW.steps) };
}
