import { Suspense } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { PageLoading, PageTitle, Pill } from "@/components/app-shell/page-parts";
import { DataList } from "@/components/list/data-list";
import { NewRoleButton } from "./new-role";

// Platform -> Roles and Authorizations: the roles (bundles of codes) and how many codes and people each has.
// docs/base-usuarios-autorizaciones.md
async function RolesPage() {
  await requireAuth(AUTH.PLATFORM_AUTHORIZATIONS_MANAGE);
  const supabase = await createClient();
  const [roles, links, holders] = await Promise.all([
    supabase.from("roles").select("code, name, description, scope").order("sort_order"),
    supabase.from("role_authorizations").select("role_code"),
    supabase.from("user_roles").select("role_code"),
  ]);
  if (roles.error) throw new Error(`Could not read the roles: ${roles.error.message}`);
  if (links.error) throw new Error(`Could not read the codes of the roles: ${links.error.message}`);
  if (holders.error) throw new Error(`Could not read who has each role: ${holders.error.message}`);

  const countBy = (rows: { role_code: string }[]) => {
    const m = new Map<string, number>();
    for (const r of rows) m.set(r.role_code, (m.get(r.role_code) ?? 0) + 1);
    return m;
  };
  const codes = countBy(links.data);
  const people = countBy(holders.data);

  return (
    <>
      <PageTitle title="Roles and Authorizations" subtitle="Each role is a bundle of codes. A person gets the codes of their roles." />
      <DataList
        id="roles"
        noun={["role", "roles"]}
        empty="No roles yet."
        actions={<NewRoleButton />}
        columns={[
          { key: "role", label: "Role" },
          { key: "for", label: "For" },
          { key: "codes", label: "Codes", type: "number", align: "right" },
          { key: "people", label: "People", type: "number", align: "right" },
          { key: "open", label: "", className: "w-10" },
        ]}
        rows={roles.data.map((r) => {
          const scope = r.scope === "platform" ? "Platform" : "Services";
          return {
            id: r.code,
            cells: {
              role: {
                value: r.name,
                also: [r.code, r.description].filter(Boolean).join(" "),
                show: (
                  <Link href={`/platform/roles/${r.code}`} className="block">
                    <span className="font-medium">{r.name}</span>
                    <code className="ml-2 text-[11px] text-nq-ink3">{r.code}</code>
                    {r.description && <span className="block truncate text-xs text-nq-ink3">{r.description}</span>}
                  </Link>
                ),
              },
              for: { value: scope, show: <Pill tone={r.scope === "platform" ? "accent" : "neutral"}>{scope}</Pill> },
              codes: { value: codes.get(r.code) ?? 0, show: <span className="tabular-nums">{codes.get(r.code) ?? 0}</span> },
              people: { value: people.get(r.code) ?? 0, show: <span className="tabular-nums">{people.get(r.code) ?? 0}</span> },
              open: {
                show: (
                  <Link href={`/platform/roles/${r.code}`} aria-label={`Open ${r.name}`} className="text-nq-ink3">
                    <ChevronRight className="size-4" strokeWidth={1.75} />
                  </Link>
                ),
              },
            },
          };
        })}
      />
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <RolesPage />
    </Suspense>
  );
}
