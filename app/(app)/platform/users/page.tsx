import { Suspense } from "react";
import { AUTH } from "@/lib/auth/codes";
import { initialsOf, requireAuth } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { PageLoading, PageTitle } from "@/components/app-shell/page-parts";
import { PeopleScreen } from "@/components/people/people-screen";
import type { Option, UserRow, UserStatus } from "@/lib/people/types";

type Row = {
  id: string;
  email: string;
  full_name: string;
  status: UserStatus;
  services: { id: string; name: string } | null;
  user_roles: { roles: { name: string; sort_order: number } | null }[];
};

// Platform -> Users: every person of every service, and the invitation of new ones (docs/base-usuarios-autorizaciones.md).
async function UsersPage() {
  await requireAuth(AUTH.PLATFORM_USERS_MANAGE);
  const supabase = await createClient();
  const [users, services, roles] = await Promise.all([
    supabase
      .from("app_users")
      .select("id, email, full_name, status, services(id, name), user_roles(roles(name, sort_order))")
      .order("full_name"),
    supabase.from("services").select("id, name").eq("status", "active").order("name"),
    supabase.from("roles").select("code, name").eq("scope", "service").order("sort_order"),
  ]);
  if (users.error) throw new Error(`Could not read the users: ${users.error.message}`);
  if (services.error) throw new Error(`Could not read the services: ${services.error.message}`);
  if (roles.error) throw new Error(`Could not read the roles: ${roles.error.message}`);

  const rows: UserRow[] = (users.data as unknown as Row[]).map((u) => ({
    id: u.id,
    initials: initialsOf(u.full_name),
    fullName: u.full_name,
    email: u.email,
    status: u.status,
    serviceId: u.services?.id ?? null,
    serviceName: u.services?.name ?? null,
    roles: u.user_roles
      .map((r) => r.roles)
      .filter((r): r is { name: string; sort_order: number } => r !== null)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((r) => r.name),
  }));
  const serviceOptions: Option[] = services.data.map((s) => ({ value: s.id, label: s.name }));
  const roleOptions: Option[] = roles.data.map((r) => ({ value: r.code, label: r.name }));

  return (
    <>
      <PageTitle title="Users" subtitle="Everyone who can log in, their service and their role." />
      <PeopleScreen
        users={rows}
        services={serviceOptions}
        roles={roleOptions}
        basePath="/platform/users"
        canInvite
        inviteLabel="Invite user"
        emptyText="No users yet."
      />
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <UsersPage />
    </Suspense>
  );
}
