"use server";

import { refresh } from "next/cache";
import { AUTH } from "@/lib/auth/codes";
import { getCurrentUser, hasAuth } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { DUTY_KEYS } from "@/lib/team/duty-types";
import { reliefIdsOf } from "@/lib/team/links";
import { coveredRoles, LINK_KINDS, ROLE_OF_KIND, UUID, type LinkKind } from "@/lib/team/types";

// Setting who works with whom (team_links). Only who manages the team (MASTER_DATA.THE_TEAM.MANAGE, the Service Admin:
// Irene, 04/12/2026). The database checks the same (RLS and the trigger public.team_links_guard).

const DATE = /^\d{4}-\d{2}-\d{2}$/;
/** A bulk assign joins every educator with every person chosen: a limit so a click can't make thousands of rows. */
const MAX_PAIRS = 5000;

type AddInput = {
  kind: LinkKind;
  memberIds: string[];
  educatorIds: string[];
  startsOn?: string | null;
  endsOn?: string | null;
};

async function manager() {
  const me = await getCurrentUser();
  if (!me?.service || !hasAuth(me, AUTH.MASTER_DATA_THE_TEAM_MANAGE)) return null;
  return { me, serviceId: me.service.id };
}

/**
 * Joins every person chosen with every educator chosen (one, or many at once: Irene, 04/12/2026, "asignar de golpe
 * todas las educadoras a todas las coordinadoras"). What is already there stays; a relief already there takes the new
 * dates. People without the role for the link are left out and said.
 */
export async function addLinks(input: AddInput): Promise<ActionResult> {
  const m = await manager();
  if (!m) return fail("You can't do this.");
  const kind = input.kind;
  if (!LINK_KINDS.includes(kind)) return fail("Unknown kind of link.");
  const memberIds = [...new Set(input.memberIds)].filter((id) => UUID.test(id));
  const educatorIds = [...new Set(input.educatorIds)].filter((id) => UUID.test(id));
  if (memberIds.length === 0 || educatorIds.length === 0) return fail("Choose at least one person on each side.");
  if (memberIds.length * educatorIds.length > MAX_PAIRS) return fail("Too many at once. Choose fewer people.");

  const startsOn = kind === "relief" ? input.startsOn || null : null;
  const endsOn = kind === "relief" ? input.endsOn || null : null;
  if (kind === "relief" && !startsOn) return fail("Choose the day the relief starts.");
  if ((startsOn && !DATE.test(startsOn)) || (endsOn && !DATE.test(endsOn))) return fail("A date is not valid.");
  if (startsOn && endsOn && endsOn < startsOn) return fail("The end can't be before the start.");

  // Only people of the service with the right role (RLS gives only the service). Who is covered by the link is an
  // educator; a coordinator also coordinates assistants (Irene, 05/12/2026: "una coordinadora también debe tener
  // asignados asistentes, no solo educadoras"). The database checks the same (public.team_links_guard).
  const covered = coveredRoles(kind);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("user_roles")
    .select("user_id, role_code, app_users!inner(service_id, status)")
    .in("user_id", [...memberIds, ...educatorIds])
    .in("role_code", [...covered, ROLE_OF_KIND[kind]])
    .eq("app_users.service_id", m.serviceId)
    .neq("app_users.status", "archived");
  if (error) return fail(`Could not read the roles: ${error.message}`);
  const has = (id: string, role: string) => data.some((r) => r.user_id === id && r.role_code === role);
  let members = memberIds.filter((id) => has(id, ROLE_OF_KIND[kind]));
  // A relief is an educator with "Relief educator" ticked in her professional details (Irene, 06/12/2026).
  if (kind === "relief") {
    const relief = await reliefIdsOf(members);
    members = members.filter((id) => relief.has(id));
  }
  const educators = educatorIds.filter((id) => covered.some((role) => has(id, role)));

  const rows = members.flatMap((memberId) =>
    educators
      .filter((educatorId) => educatorId !== memberId)
      .map((educatorId) => ({
        service_id: m.serviceId,
        kind,
        member_id: memberId,
        educator_id: educatorId,
        starts_on: startsOn,
        ends_on: endsOn,
      })),
  );
  if (rows.length === 0) return fail("Nothing to add: check the roles of the people chosen.");

  const saved = await supabase
    .from("team_links")
    .upsert(rows, { onConflict: "kind,member_id,educator_id", ignoreDuplicates: kind !== "relief" });
  if (saved.error) {
    return fail(saved.error.code === "42501" ? "You can't do this." : `Could not save: ${saved.error.message}`);
  }

  const left = memberIds.length - members.length + (educatorIds.length - educators.length);
  refresh();
  return ok(
    `${rows.length === 1 ? "1 link" : `${rows.length} links`} saved.` +
      (left > 0 ? ` ${left === 1 ? "1 person was" : `${left} people were`} left out: they don't have the role.` : ""),
  );
}

/**
 * Takes away every link of this kind between the people chosen and the educators chosen ("None" on a column or a row
 * of "Who works with whom": Irene, 05/12/2026). They stop seeing those educators at once.
 */
export async function removeLinks(input: Pick<AddInput, "kind" | "memberIds" | "educatorIds">): Promise<ActionResult> {
  const m = await manager();
  if (!m) return fail("You can't do this.");
  if (!LINK_KINDS.includes(input.kind)) return fail("Unknown kind of link.");
  const memberIds = [...new Set(input.memberIds)].filter((id) => UUID.test(id));
  const educatorIds = [...new Set(input.educatorIds)].filter((id) => UUID.test(id));
  if (memberIds.length === 0 || educatorIds.length === 0) return ok("Nothing to remove.");
  if (memberIds.length * educatorIds.length > MAX_PAIRS) return fail("Too many at once. Choose fewer people.");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("team_links")
    .delete()
    .eq("kind", input.kind)
    .in("member_id", memberIds)
    .in("educator_id", educatorIds)
    .select("id");
  if (error) return fail(`Could not remove them: ${error.message}`);
  refresh();
  const n = data?.length ?? 0;
  return ok(n === 1 ? "1 link removed." : `${n} links removed.`);
}

/** Takes a link away (the person stops seeing that educator at once). */
export async function removeLink(id: string): Promise<ActionResult> {
  const m = await manager();
  if (!m) return fail("You can't do this.");
  if (!UUID.test(id)) return fail("Link not found.");
  const supabase = await createClient();
  const { data, error } = await supabase.from("team_links").delete().eq("id", id).select("id");
  if (error) return fail(`Could not remove it: ${error.message}`);
  if (!data?.length) return fail("Link not found.");
  refresh();
  return ok("Removed.");
}

/**
 * Says whether a coordinator is responsible for a kind of work (Irene, 21/12/2026: "se dirá si esa coordinadora es
 * responsable de los medical condition plan o no"). Only who manages the team. It only decides whose To do gets the
 * notices of that kind: she can still open, approve and edit (the database does not change).
 */
export async function setDuty(personId: string, duty: string, responsible: boolean): Promise<ActionResult> {
  const m = await manager();
  if (!m) return fail("You can't do this.");
  if (!UUID.test(personId)) return fail("Person not found.");
  if (!DUTY_KEYS.includes(duty)) return fail("Unknown kind of work.");
  const supabase = await createClient();
  const role = await supabase
    .from("user_roles")
    .select("user_id, app_users!inner(service_id)")
    .eq("user_id", personId)
    .eq("role_code", "COORDINATOR")
    .eq("app_users.service_id", m.serviceId);
  if (role.error) return fail(`Could not read the roles: ${role.error.message}`);
  if (!role.data?.length) return fail("Only a coordinator of this service can be responsible for this.");
  const saved = await supabase.from("team_duties").upsert({ user_id: personId, duty, responsible }, { onConflict: "user_id,duty" });
  if (saved.error) {
    return fail(saved.error.code === "42501" ? "You can't do this." : `Could not save: ${saved.error.message}`);
  }
  refresh();
  return ok(responsible ? "Saved: she receives these notices." : "Saved: she does not receive these notices.");
}
