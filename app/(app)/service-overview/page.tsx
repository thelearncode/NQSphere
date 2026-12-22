import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getServiceOverview } from "@/lib/todo/engine";
import type { TodoRow } from "@/lib/todo/types";
import { MENU_ICONS } from "@/components/app-shell/icons";
import { PageLoading, PageTitle, Panel } from "@/components/app-shell/page-parts";
import { TodoFailed, TodoRows } from "@/components/todo/todo-rows";
import { OverviewInOrder } from "@/components/todo/service-overview";

// Service overview, the whole list (from "View all" on Home): what others have to do and who follows the service only
// controls, by menu (Irene, 21/12/2026; docs/base-todo-aprobaciones.md). The same page for everybody: each person sees
// only what their menus follow. Not To do: it does not count in the bell or the menu.
async function OverviewPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login");
  const { rows, failed, watching } = await getServiceOverview();
  if (!watching && rows.length === 0) redirect("/");
  const byEntry = new Map<string, TodoRow[]>();
  for (const r of rows) byEntry.set(r.entryKey, [...(byEntry.get(r.entryKey) ?? []), r]);
  // Red first (the rows come sorted: the first of each menu is its most urgent).
  const groups = [...byEntry.values()].sort((a, b) => Number(b.some((r) => r.urgency === "red")) - Number(a.some((r) => r.urgency === "red")));
  return (
    <>
      <PageTitle title="Service overview" subtitle="What others have to do and you follow" />
      <div className="space-y-5">
        {groups.length === 0 && (
          <Panel>
            <OverviewInOrder />
          </Panel>
        )}
        {groups.map((group) => {
          const Icon = MENU_ICONS[group[0].entryIcon];
          return (
            <section key={group[0].entryKey}>
              <p className="mb-3 flex items-center gap-1.5 text-[13px] text-nq-ink2">
                <Icon className="size-[15px]" strokeWidth={1.75} />
                {group[0].entryLabel}
              </p>
              <Panel>
                <TodoRows rows={group} />
              </Panel>
            </section>
          );
        })}
        <TodoFailed failed={failed} />
      </div>
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <OverviewPage />
    </Suspense>
  );
}
