import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth, initialsOf, requireAuth } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { todayIn } from "@/lib/time-zones";
import { BackLink, PageLoading, PageTitle, Panel, Pill, SectionLabel } from "@/components/app-shell/page-parts";
import { STATUS, type UserStatus } from "@/lib/people/types";
import { ServiceEditor } from "./service-editor";
import { PeopleScreen } from "@/components/people/people-screen";
import { ModulesPanel, type ContractRow } from "./modules-panel";
import { InviteAdminButton } from "./invite-admin";

/** The role Irene gives from here: the admin of the service (the "FDC admin"; Irene, 04/12/2026). */
const SERVICE_ADMIN = "SERVICE_ADMIN";

type Person = {
  id: string;
  full_name: string;
  email: string;
  status: UserStatus;
  user_roles: { role_code: string; roles: { name: string; sort_order: number } | null }[];
};

// One service: its data, its modules and its people. Irene creates here only the service admin; the rest of the people
// of the service are created by the service itself, from its master data (another thread).
async function ServicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const me = await requireAuth(AUTH.PLATFORM_SERVICES_MANAGE);
  const supabase = await createClient();
  const [service, contracts, modules, people, adminRole] = await Promise.all([
    supabase
      .from("services")
      .select("id, code, name, address_line1, suburb, state, postcode, address_source, address_source_id, phone, email, time_zone, status")
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("service_modules")
      .select("id, module_code, starts_on, ends_on")
      .eq("service_id", id)
      .order("starts_on", { ascending: false }),
    supabase.from("modules").select("code, name, is_mandatory").order("sort_order"),
    supabase
      .from("app_users")
      .select("id, full_name, email, status, user_roles(role_code, roles(name, sort_order))")
      .eq("service_id", id)
      .order("full_name"),
    supabase.from("roles").select("code, name").eq("code", SERVICE_ADMIN).maybeSingle(),
  ]);
  if (service.error) throw new Error(`Could not read the service: ${service.error.message}`);
  if (!service.data) notFound();
  if (contracts.error) throw new Error(`Could not read the modules of the service: ${contracts.error.message}`);
  if (modules.error) throw new Error(`Could not read the modules: ${modules.error.message}`);
  if (people.error) throw new Error(`Could not read the people of the service: ${people.error.message}`);

  const s = service.data;
  const today = todayIn(s.time_zone);
  const moduleInfo = new Map(modules.data.map((m) => [m.code, m]));
  const rows: ContractRow[] = contracts.data.map((c) => ({
    id: c.id,
    moduleCode: c.module_code,
    moduleName: moduleInfo.get(c.module_code)?.name ?? c.module_code,
    mandatory: moduleInfo.get(c.module_code)?.is_mandatory ?? false,
    startsOn: c.starts_on,
    endsOn: c.ends_on,
    state: c.starts_on > today ? "future" : c.ends_on && c.ends_on <= today ? "ended" : "active",
  }));
  const team = people.data as unknown as Person[];
  const admins = team.filter((p) => p.user_roles.some((r) => r.role_code === SERVICE_ADMIN));
  const canInvite = hasAuth(me, AUTH.PLATFORM_USERS_MANAGE) && adminRole.data !== null && s.status === "active";

  return (
    <>
      <BackLink href="/platform/services" label="Services" />
      <PageTitle title={s.name} subtitle={`Code ${s.code}`} />

      <ServiceEditor
        id={s.id}
        initial={{
          name: s.name,
          line1: s.address_line1 ?? "",
          suburb: s.suburb ?? "",
          state: s.state ?? "",
          postcode: s.postcode ?? "",
          addressSource: s.address_source ?? "",
          addressSourceId: s.address_source_id ?? "",
          phone: s.phone ?? "",
          email: s.email ?? "",
          timeZone: s.time_zone,
          status: s.status,
        }}
      />

      <SectionLabel label="Modules" note={`Today: ${rows.filter((r) => r.state === "active").length}`} className="mt-7" />
      <ModulesPanel
        serviceId={s.id}
        rows={rows}
        modules={modules.data.map((m) => ({ value: m.code, label: m.name }))}
        today={today}
      />

      <SectionLabel label="Service admin" className="mt-7" />
      <Panel className="py-2">
        {admins.length === 0 && <p className="py-2 text-sm text-nq-ink3">This service has no admin yet.</p>}
        {admins.map((p) => (
          <PersonLine key={p.id} person={p} />
        ))}
        {canInvite && (
          <div className="border-t border-nq-line pt-2.5 first:border-t-0">
            <InviteAdminButton
              service={{ value: s.id, label: s.name }}
              role={{ value: adminRole.data!.code, label: adminRole.data!.name }}
            />
          </div>
        )}
      </Panel>

      <SectionLabel label="Everyone in this service" note={team.length} className="mt-7" />
      {/* The same list as Platform -> Users (sort and filter in every column), only this service. */}
      <PeopleScreen
        users={team.map((p) => ({
          id: p.id,
          initials: initialsOf(p.full_name),
          fullName: p.full_name,
          email: p.email,
          status: p.status,
          serviceId: s.id,
          serviceName: s.name,
          roles: p.user_roles
            .map((r) => r.roles)
            .filter((r): r is { name: string; sort_order: number } => r !== null)
            .sort((a, b) => a.sort_order - b.sort_order)
            .map((r) => r.name),
        }))}
        services={null}
        roles={[]}
        basePath="/platform/users"
        canInvite={false}
        inviteLabel=""
        emptyText="Nobody yet."
      />
    </>
  );
}

function PersonLine({ person }: { person: Person }) {
  const roles = person.user_roles
    .map((r) => r.roles)
    .filter((r): r is { name: string; sort_order: number } => r !== null)
    .sort((a, b) => a.sort_order - b.sort_order);
  return (
    <Link
      href={`/platform/users/${person.id}`}
      className="flex items-center gap-3 border-t border-nq-line py-2.5 text-sm first:border-t-0 hover:text-nq-acc"
    >
      <span className="min-w-0 flex-1">
        <span className="font-medium">{person.full_name}</span>
        <span className="ml-2 text-xs text-nq-ink3">{person.email}</span>
      </span>
      <span className="flex gap-1">
        {roles.map((r) => (
          <Pill key={r.name}>{r.name}</Pill>
        ))}
      </span>
      <Pill tone={STATUS[person.status].tone}>{STATUS[person.status].label}</Pill>
    </Link>
  );
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <ServicePage params={params} />
    </Suspense>
  );
}
