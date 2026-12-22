import "server-only";
import { AUTH } from "@/lib/auth/codes";
import { dutiesOffOf } from "@/lib/team/duties";
import { DUTIES } from "@/lib/team/duty-types";
import type { TodoProvider } from "@/lib/todo/provider";
import type { TodoItem } from "@/lib/todo/types";

type Educator = { id: string; full_name: string; user_roles: { role_code: string }[] };

/**
 * "Educator without a coordinator" (Irene, 04/12/2026): an educator nobody coordinates has nobody to approve her things,
 * and nobody but the Service Admin sees her. One row per educator (not archived), for who manages the team; the button
 * opens her file, where "Her team" is. A coordinator link counts whatever its dates (only a relief has dates).
 * The same for an assistant (Irene, 05/12/2026: a coordinator also coordinates assistants, and The Team marks the
 * ones without one): "Assistant without a coordinator".
 */
export const educatorsWithoutCoordinatorTodo: TodoProvider = {
  key: "no-coordinator",
  entryKey: "the-team",
  needs: AUTH.MASTER_DATA_THE_TEAM_MANAGE,
  async load({ supabase, user }) {
    const [educators, links] = await Promise.all([
      supabase
        .from("app_users")
        .select("id, full_name, user_roles!inner(role_code)")
        .eq("service_id", user.service?.id ?? "")
        .neq("status", "archived")
        .in("user_roles.role_code", ["EDUCATOR", "ASSISTANT"])
        .order("full_name"),
      supabase.from("team_links").select("educator_id").eq("kind", "coordinator"),
    ]);
    if (educators.error) throw new Error(educators.error.message);
    if (links.error) throw new Error(links.error.message);
    const coordinated = new Set((links.data ?? []).map((l) => l.educator_id as string));

    return ((educators.data ?? []) as unknown as Educator[])
      .filter((e) => !coordinated.has(e.id))
      .map((e) => ({
        id: `no-coordinator:${e.id}`,
        urgency: "orange" as const,
        title: e.user_roles.some((r) => r.role_code === "EDUCATOR") ? "Educator without a coordinator" : "Assistant without a coordinator",
        detail: e.full_name,
        action: "Assign",
        href: `/master-data/the-team/${e.id}`,
      }));
  },
};

/**
 * "Nobody is responsible for <kind of work>" (Irene, 21/12/2026, docs/base-the-team.md): the notices of a kind of work
 * (Medical Conditions, Support Plans...) reach only the coordinators responsible for it. If every coordinator of an
 * educator has said No, nobody would be told. One row per kind of work, for who manages the team; the button opens The
 * Team (or the file of the educator, if it is only one). An educator with no coordinator at all has her own row above.
 */
export const nobodyResponsibleTodo: TodoProvider = {
  key: "nobody-responsible",
  entryKey: "the-team",
  needs: AUTH.MASTER_DATA_THE_TEAM_MANAGE,
  async load({ supabase, user }) {
    const [educators, links] = await Promise.all([
      supabase
        .from("app_users")
        .select("id, full_name, user_roles!inner(role_code)")
        .eq("service_id", user.service?.id ?? "")
        .neq("status", "archived")
        .eq("user_roles.role_code", "EDUCATOR")
        .order("full_name"),
      supabase.from("team_links").select("member_id, educator_id").eq("kind", "coordinator"),
    ]);
    if (educators.error) throw new Error(educators.error.message);
    if (links.error) throw new Error(links.error.message);
    const coordinatorsOf = new Map<string, string[]>();
    for (const l of links.data ?? []) {
      const list = coordinatorsOf.get(l.educator_id as string) ?? [];
      list.push(l.member_id as string);
      coordinatorsOf.set(l.educator_id as string, list);
    }
    const off = await dutiesOffOf([...new Set((links.data ?? []).map((l) => l.member_id as string))]);

    const items: TodoItem[] = [];
    for (const duty of DUTIES.filter((d) => d.built)) {
      const orphans = ((educators.data ?? []) as unknown as Educator[]).filter((e) => {
        const coordinators = coordinatorsOf.get(e.id) ?? [];
        return coordinators.length > 0 && coordinators.every((c) => off.get(c)?.has(duty.key));
      });
      if (orphans.length === 0) continue;
      const names = orphans.slice(0, 3).map((e) => e.full_name).join(", ");
      items.push({
        id: `nobody-responsible:${duty.key}`,
        urgency: "orange",
        title: `Nobody is responsible for ${duty.label} of ${orphans.length === 1 ? "1 educator" : `${orphans.length} educators`}`,
        detail: `${names}${orphans.length > 3 ? ` and ${orphans.length - 3} more` : ""}`,
        action: "Open",
        href: orphans.length === 1 ? `/master-data/the-team/${orphans[0].id}` : "/master-data/the-team",
      });
    }
    return items;
  },
};
