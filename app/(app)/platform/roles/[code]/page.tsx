import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { DEFAULT_TIME_ZONE, requireAuth } from "@/lib/auth/current-user";
import { groupCodes } from "@/lib/auth/catalogue";
import { lockedCodes } from "@/lib/auth/locked";
import { readCatalogue } from "@/lib/auth/read-catalogue";
import { createClient } from "@/lib/supabase/server";
import { BackLink, PageLoading, PageTitle, Panel, Pill, SectionLabel } from "@/components/app-shell/page-parts";
import { ChangeHistory } from "@/components/auth/change-history";
import { STATUS, type UserStatus } from "@/lib/people/types";
import { RoleEditor } from "./role-editor";

type Holder = { app_users: { id: string; full_name: string; status: string; services: { name: string } | null } | null };

// One role: its name, its codes (ticked by block of the menu), who has it and the history of its codes.
async function RolePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const me = await requireAuth(AUTH.PLATFORM_AUTHORIZATIONS_MANAGE);
  const supabase = await createClient();
  const [role, links, holders, catalogue] = await Promise.all([
    supabase.from("roles").select("code, name, description, scope").eq("code", code).maybeSingle(),
    supabase.from("role_authorizations").select("authorization_code").eq("role_code", code),
    supabase.from("user_roles").select("app_users(id, full_name, status, services(name))").eq("role_code", code),
    readCatalogue(),
  ]);
  if (role.error) throw new Error(`Could not read the role: ${role.error.message}`);
  if (!role.data) notFound();
  if (links.error) throw new Error(`Could not read the codes of the role: ${links.error.message}`);
  if (holders.error) throw new Error(`Could not read who has the role: ${holders.error.message}`);

  const scope = role.data.scope;
  const groups = groupCodes(catalogue.filter((c) => c.scope === scope));
  const people = (holders.data as unknown as Holder[])
    .map((h) => h.app_users)
    .filter((u): u is NonNullable<Holder["app_users"]> => u !== null)
    .sort((a, b) => a.full_name.localeCompare(b.full_name));

  return (
    <>
      <BackLink href="/platform/roles" label="Roles and Authorizations" />
      <PageTitle
        title={role.data.name}
        subtitle={role.data.scope === "platform" ? "A role for people of the platform." : "A role for people of a service."}
      />
      <RoleEditor
        role={{ code: role.data.code, name: role.data.name, description: role.data.description ?? "" }}
        groups={groups}
        codes={links.data.map((l) => l.authorization_code)}
        locked={lockedCodes(role.data.code)}
        canDelete={people.length === 0 && role.data.code !== "MASTER_ADMIN"}
      />

      <SectionLabel label="People with this role" note={people.length} className="mt-7" />
      <Panel className="py-2">
        {people.length === 0 && <p className="py-2 text-sm text-nq-ink3">Nobody has this role yet.</p>}
        {people.map((p) => (
          <Link
            key={p.id}
            href={`/platform/users/${p.id}`}
            className="flex items-center gap-3 border-t border-nq-line py-2.5 text-sm first:border-t-0 hover:text-nq-acc"
          >
            <span className="flex-1 font-medium">{p.full_name}</span>
            <span className="text-nq-ink3">{p.services?.name ?? "Platform"}</span>
            {p.status !== "active" && (
              <Pill tone={p.status === "invited" ? "warn" : "neutral"}>{STATUS[p.status as UserStatus]?.label ?? p.status}</Pill>
            )}
          </Link>
        ))}
      </Panel>

      <ChangeHistory roleCode={role.data.code} timeZone={me.service?.timeZone ?? DEFAULT_TIME_ZONE} />
    </>
  );
}

export default function Page({ params }: { params: Promise<{ code: string }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <RolePage params={params} />
    </Suspense>
  );
}
