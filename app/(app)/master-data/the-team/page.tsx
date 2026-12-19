import { Suspense } from "react";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth, initialsOf, requireAuth } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { isTeamRole, type Option, type UserRow, type UserStatus } from "@/lib/people/types";
import { PageLoading, PageTitle } from "@/components/app-shell/page-parts";
import { PeopleScreen } from "@/components/people/people-screen";
import Link from "next/link";
import { Link2 } from "lucide-react";
import { Button } from "@/components/ui/button";

type RoleInfo = { code: string; name: string; scope: string; sort_order: number };
type Row = {
  id: string;
  email: string;
  full_name: string;
  status: UserStatus;
  user_roles: { roles: RoleInfo | null }[];
};

// Master Data -> The Team: the people of the service (not the parents: they are added from Parents). "Add person" with
// a role sends the invitation; the person is in The Team at once (Irene, 04/12/2026: one place, in terms of roles; see
// docs/base-usuarios-autorizaciones.md). The same list, invitation and file as Platform -> Users (components/people).
// What The Team adds later (training, documents, home...) is the master data thread: it extends this page, not a new one.
async function TheTeamPage() {
  const me = await requireAuth(AUTH.MASTER_DATA_THE_TEAM);
  const serviceId = me.service?.id;
  const canManage = hasAuth(me, AUTH.MASTER_DATA_THE_TEAM_MANAGE);
  const supabase = await createClient();
  const [people, roles, coordinated] = await Promise.all([
    supabase
      .from("app_users")
      .select("id, email, full_name, status, user_roles(roles(code, name, scope, sort_order))")
      .eq("service_id", serviceId ?? "")
      .order("full_name"),
    supabase.from("roles").select("code, name, scope").eq("scope", "service").order("sort_order"),
    // Educators and assistants with a coordinator (team_links): the others get the mark "No coordinator" (Irene,
    // 05/12/2026; assistants too: "que también se vea aquí cuando una asistenta no tiene coordinadora asignada").
    supabase.from("team_links").select("educator_id, member:app_users!team_links_member_id_fkey(full_name)").eq("kind", "coordinator"),
  ]);
  if (people.error) throw new Error(`Could not read the team: ${people.error.message}`);
  if (roles.error) throw new Error(`Could not read the roles: ${roles.error.message}`);
  if (coordinated.error) throw new Error(`Could not read who works with whom: ${coordinated.error.message}`);
  const coordinatorsOf = new Map<string, string[]>();
  for (const l of coordinated.data as unknown as { educator_id: string; member: { full_name: string } | null }[]) {
    if (!l.member) continue;
    coordinatorsOf.set(l.educator_id, [...(coordinatorsOf.get(l.educator_id) ?? []), l.member.full_name]);
  }

  const rows: UserRow[] = (people.data as unknown as Row[])
    .map((u) => ({ u, roles: u.user_roles.map((r) => r.roles).filter((r): r is RoleInfo => r !== null) }))
    // Somebody who only has roles that are not of the team (a parent) is not in The Team.
    .filter(({ roles: list }) => list.length === 0 || list.some(isTeamRole))
    .map(({ u, roles: list }) => ({
      id: u.id,
      initials: initialsOf(u.full_name),
      fullName: u.full_name,
      email: u.email,
      status: u.status,
      serviceId: serviceId ?? null,
      serviceName: me.service?.name ?? null,
      roles: list.filter(isTeamRole).sort((a, b) => a.sort_order - b.sort_order).map((r) => r.name),
      coordinators: list.some((r) => r.code === "EDUCATOR" || r.code === "ASSISTANT")
        ? (coordinatorsOf.get(u.id) ?? []).sort()
        : undefined,
    }));
  const roleOptions: Option[] = roles.data.filter(isTeamRole).map((r) => ({ value: r.code, label: r.name }));

  return (
    <>
      <PageTitle title="The Team" subtitle="Everyone who works in your service, and their role." />
      <PeopleScreen
        users={rows}
        services={null}
        roles={roleOptions}
        basePath="/master-data/the-team"
        canInvite={canManage}
        inviteLabel="Add person"
        importRoles={roleOptions}
        emptyText="Nobody in the team yet."
        actions={
          canManage && (
            <Button variant="outline" asChild>
              <Link href="/master-data/the-team/links">
                <Link2 className="size-4" strokeWidth={1.75} />
                Who works with whom
              </Link>
            </Button>
          )
        }
      />
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <TheTeamPage />
    </Suspense>
  );
}
