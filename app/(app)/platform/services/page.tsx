import { Suspense } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { todayIn } from "@/lib/time-zones";
import { PageLoading, PageTitle, Pill } from "@/components/app-shell/page-parts";
import { DataList } from "@/components/list/data-list";
import { NewServiceButton } from "./new-service";

type Row = {
  id: string;
  code: string;
  name: string;
  suburb: string | null;
  state: string | null;
  time_zone: string;
  status: "active" | "archived";
  service_modules: { starts_on: string; ends_on: string | null }[];
  app_users: { count: number }[];
};

// Platform -> Services: every service, with its modules in force today and its people.
async function ServicesPage() {
  await requireAuth(AUTH.PLATFORM_SERVICES_MANAGE);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("services")
    .select("id, code, name, suburb, state, time_zone, status, service_modules(starts_on, ends_on), app_users(count)")
    .order("name");
  if (error) throw new Error(`Could not read the services: ${error.message}`);
  const rows = data as unknown as Row[];

  return (
    <>
      <PageTitle title="Services" subtitle="The services on NQSphere, their data and the modules they have contracted." />
      <DataList
        id="services"
        noun={["service", "services"]}
        empty="No services yet."
        actions={<NewServiceButton />}
        columns={[
          { key: "service", label: "Service" },
          { key: "where", label: "Where" },
          { key: "modules", label: "Modules today", type: "number", align: "right" },
          { key: "people", label: "People", type: "number", align: "right" },
          { key: "status", label: "Status" },
          { key: "open", label: "", className: "w-10" },
        ]}
        rows={rows.map((s) => {
          const today = todayIn(s.time_zone);
          const modules = s.service_modules.filter((m) => m.starts_on <= today && (!m.ends_on || m.ends_on > today));
          const where = [s.suburb, s.state].filter(Boolean).join(", ");
          const status = s.status === "active" ? "Active" : "Archived";
          return {
            id: s.id,
            cells: {
              service: {
                value: s.name,
                also: s.code,
                show: (
                  <Link href={`/platform/services/${s.id}`} className="block">
                    <span className="font-medium">{s.name}</span>
                    <code className="ml-2 text-[11px] text-nq-ink3">{s.code}</code>
                  </Link>
                ),
              },
              where: { value: where, show: <span className="text-nq-ink2">{where || "-"}</span> },
              modules: { value: modules.length, show: <span className="tabular-nums">{modules.length}</span> },
              people: { value: s.app_users[0]?.count ?? 0, show: <span className="tabular-nums">{s.app_users[0]?.count ?? 0}</span> },
              status: { value: status, show: <Pill tone={s.status === "active" ? "ok" : "neutral"}>{status}</Pill> },
              open: {
                show: (
                  <Link href={`/platform/services/${s.id}`} aria-label={`Open ${s.name}`} className="text-nq-ink3">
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
      <ServicesPage />
    </Suspense>
  );
}
