import "server-only";
import { getCurrentUser, type CurrentUser } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { teamAccess } from "@/lib/team/links";
import { UUID } from "@/lib/growth/types";

// Who may change a Growth Plan, for the actions of lib/growth (docs/base-growth-plan.md). The database checks it again (RLS).

export const denied = (code: string | undefined, message: string) =>
  code === "42501" ? "You can't change this plan." : message;

export type Writable = {
  me: CurrentUser & { profile: NonNullable<CurrentUser["profile"]> };
  serviceId: string;
  educatorId: string;
};

/** The plan, if the person logged in may change it; otherwise why not. */
export async function writablePlan(planId: string): Promise<Writable | { error: string }> {
  const me = await getCurrentUser();
  if (!me?.service || !me.profile) return { error: "You can't do this." };
  if (!UUID.test(planId)) return { error: "Plan not found." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("growth_plans")
    .select("service_id, educator_id, closed_on")
    .eq("id", planId)
    .maybeSingle();
  if (error) return { error: `Could not read the plan: ${error.message}` };
  if (!data || data.service_id !== me.service.id) return { error: "Plan not found." };
  if (data.closed_on) return { error: "This plan is closed." };
  if ((await teamAccess(data.educator_id as string)) !== "edit") return { error: "You can't change this plan." };
  return {
    me: { ...me, profile: me.profile },
    serviceId: data.service_id as string,
    educatorId: data.educator_id as string,
  };
}

/** The coordinator (not the educator) of an open plan: who makes check-ins and family feedback rounds; otherwise why not. */
export async function coordinatorOf(planId: string): Promise<Writable | { error: string }> {
  const w = await writablePlan(planId);
  if ("error" in w) return w;
  if (w.me.id === w.educatorId) return { error: "Your coordinator does this." };
  return w;
}
