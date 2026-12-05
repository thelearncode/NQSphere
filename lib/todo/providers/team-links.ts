import "server-only";
import { AUTH } from "@/lib/auth/codes";
import type { TodoProvider } from "@/lib/todo/provider";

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
