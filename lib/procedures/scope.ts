import "server-only";
import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth, requireAuth, timeZoneOf, type CurrentUser } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";

// Whose procedures a screen shows. The same screens for a service (its own) and for NQSphere, which publishes the
// procedures of each service from Platform -> Services -> the service (Irene, 13/12/2026).

export type ProcedureScope = {
  me: CurrentUser;
  serviceId: string;
  serviceName: string;
  zone: string;
  /** NQSphere working on a service that is not its own. */
  platform: boolean;
  manages: boolean;
  /** Where the screens of these procedures live. */
  base: string;
  /** False on the platform until the SQL that lets NQSphere in has been run. */
  ready: boolean;
};

/** `platformService`: the id in the address of the platform screens; null for the person's own service. */
export async function procedureScope(platformService: string | null): Promise<ProcedureScope> {
  if (platformService === null) {
    const me = await requireAuth(AUTH.GOVERNANCE_PROCEDURES);
    if (!me.service) notFound();
    return {
      me,
      serviceId: me.service.id,
      serviceName: me.service.name,
      zone: timeZoneOf(me),
      platform: false,
      manages: hasAuth(me, AUTH.GOVERNANCE_PROCEDURES_MANAGE),
      base: "/governance/procedures",
      ready: true,
    };
  }
  const me = await requireAuth(AUTH.PLATFORM_SERVICES_MANAGE);
  if (!/^[0-9a-f-]{36}$/i.test(platformService)) notFound();
  const supabase = await createClient();
  const [service, allowed] = await Promise.all([
    supabase.from("services").select("name, time_zone").eq("id", platformService).maybeSingle(),
    // Only exists once the SQL that keeps NQSphere's drafts apart has been run.
    supabase.rpc("procedure_is_nqsphere"),
  ]);
  if (service.error) throw new Error(`Could not read the service: ${service.error.message}`);
  if (!service.data) notFound();
  return {
    me,
    serviceId: platformService,
    serviceName: service.data.name,
    zone: service.data.time_zone,
    platform: true,
    manages: true,
    base: `/platform/services/${platformService}/procedures`,
    ready: allowed.data === true,
  };
}
