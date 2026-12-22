import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { DEFAULT_TIME_ZONE, getCurrentUser, hasAuth, type CurrentUser } from "@/lib/auth/current-user";
import { MODE_ROLE_NAME } from "@/lib/auth/modes";
import { createClient } from "@/lib/supabase/server";
import { hasEnvVars } from "@/lib/utils";
import { PageLoading, PageTitle, Panel, SectionLabel } from "@/components/app-shell/page-parts";
import { TodoCard, TodoCardLoading } from "@/components/todo/todo-card";
import { ServiceOverviewCard } from "@/components/todo/service-overview";
import { ComingUp, ComingUpLoading } from "@/components/calendar/coming-up";
import { MedicalToday } from "@/components/care-plans/medical-today";
import { ParentToday } from "@/components/home/parent-today";
import { myRoleCodes } from "@/lib/chat/read";

// Home, the same page for every role (docs/base-menu-basico.md): in the middle what is for TODAY (each module adds its
// part when it is built), on the right To do and Coming up. Today the middle only has the Platform summary of the master.

function greetingFor(now: Date, timeZone: string) {
  const hour = Number(new Intl.DateTimeFormat("en-AU", { hour: "numeric", hourCycle: "h23", timeZone }).format(now));
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

async function PlatformSummary({ user }: { user: CurrentUser }) {
  const supabase = await createClient();
  const count = async (table: "services" | "app_users" | "roles") => {
    const { count, error } = await supabase.from(table).select("*", { count: "exact", head: true });
    if (error) throw new Error(`Could not count ${table}: ${error.message}`);
    return count ?? 0;
  };
  const rows = [
    { label: "Services", href: "/platform/services", code: AUTH.PLATFORM_SERVICES_MANAGE, table: "services" as const },
    { label: "Users", href: "/platform/users", code: AUTH.PLATFORM_USERS_MANAGE, table: "app_users" as const },
    { label: "Roles", href: "/platform/roles", code: AUTH.PLATFORM_AUTHORIZATIONS_MANAGE, table: "roles" as const },
  ].filter((r) => hasAuth(user, r.code));
  const counts = await Promise.all(rows.map((r) => count(r.table)));

  return (
    <>
      <SectionLabel label="Platform" />
      <Panel className="py-2">
        {rows.map((r, i) => (
          <div key={r.href} className="flex items-center gap-4 border-t border-nq-line py-3 first:border-t-0">
            <p className="flex-1 font-medium">{r.label}</p>
            <p className="text-nq-ink3">{counts[i]}</p>
            <Link
              href={r.href}
              className="rounded-lg border border-nq-line2 bg-white px-3.5 py-[7px] text-[13px] hover:bg-nq-hover"
            >
              Open
            </Link>
          </div>
        ))}
      </Panel>
    </>
  );
}

async function HomeContent() {
  if (!hasEnvVars) redirect("/auth/login");
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login");

  if (!user.profile) {
    return (
      <>
        <PageTitle title="Welcome" />
        <Panel>
          <p>Your account is not set up in NQSphere yet.</p>
          <p className="mt-1 text-[13px] text-nq-ink3">Please ask your service to finish setting it up.</p>
        </Panel>
      </>
    );
  }

  const now = new Date();
  const timeZone = user.service?.timeZone ?? DEFAULT_TIME_ZONE;
  const firstName = user.profile.fullName.split(/\s+/)[0];
  const today = new Intl.DateTimeFormat("en-AU", { weekday: "long", day: "numeric", month: "long", timeZone }).format(now);
  // A person with two modes sees the role they work as, not both.
  const subtitle = [today.replace(",", ""), ...(user.modes ? [MODE_ROLE_NAME[user.modes.active]] : user.roles)].join(" · ");
  const isPlatform =
    hasAuth(user, AUTH.PLATFORM_SERVICES_MANAGE) ||
    hasAuth(user, AUTH.PLATFORM_USERS_MANAGE) ||
    hasAuth(user, AUTH.PLATFORM_AUTHORIZATIONS_MANAGE);

  // A parent and nothing else (the same rule as Daily Routine and Weekly Menu): her children's day and the menu.
  const codes = isPlatform ? [] : await myRoleCodes(user);
  const isParent = codes.length > 0 && codes.every((c) => c === "PARENT");

  return (
    <>
      <PageTitle title={`${greetingFor(now, timeZone)}, ${firstName}`} subtitle={subtitle} />
      {/* The whole width of the screen (Irene, 05/12/2026: "quiero que se ajuste al máximo al screen"): the middle takes
          what is left, the right column grows with the screen (30%, never under 340 px). On a narrow screen, one column. */}
      <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(340px,30%)]">
        <div>
          {isPlatform ? (
            <PlatformSummary user={user} />
          ) : isParent ? (
            <Suspense fallback={null}>
              <ParentToday me={user} />
            </Suspense>
          ) : (
            <>
              <SectionLabel label="Today" />
              <Panel>
                <p className="text-nq-ink2">What you need today will show here as each menu is built.</p>
              </Panel>
              <Suspense fallback={null}>
                <MedicalToday me={user} />
              </Suspense>
            </>
          )}
        </div>
        <aside className="lg:sticky lg:top-5">
          {/* To do: everything to do that has no time, from every menu (one engine, docs/base-todo-aprobaciones.md). */}
          <Suspense fallback={<TodoCardLoading />}>
            <TodoCard />
          </Suspense>
          {/* Service overview: what others have to do and the coordinator only follows (Irene, 21/12/2026). Only for who
              follows something. */}
          <Suspense fallback={null}>
            <ServiceOverviewCard />
          </Suspense>
          {/* Coming up: what has a date in the next 10 days, from Calendar (docs/base-calendario.md). Only for who
              has the calendar. */}
          {hasAuth(user, AUTH.CALENDAR) && (
            <Suspense fallback={<ComingUpLoading />}>
              <ComingUp />
            </Suspense>
          )}
        </aside>
      </div>
    </>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <HomeContent />
    </Suspense>
  );
}
