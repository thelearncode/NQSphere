import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { formatDateTime } from "@/lib/date-format";
import { todayIn } from "@/lib/time-zones";
import { weekTitle } from "@/lib/calendar/days";
import { todayDayIn } from "@/lib/weekly-menu/model";
import { readPublishedMenu } from "@/lib/weekly-menu/read";
import { BackLink, PageLoading } from "@/components/app-shell/page-parts";
import { MenuRead } from "@/components/weekly-menu/menu-read";
import { PrintMenuButton } from "@/components/weekly-menu/print-menu-button";

// One published menu, as the parents read it (the coordinator and who manages the team; docs/base-weekly-menu.md,
// mockup #coordinator-week). Read only. RLS decides who may open it (public.can_see_team_member).
async function MenuPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireAuth(AUTH.CARE_WEEKLY_MENU);
  const { id } = await params;
  const menu = await readPublishedMenu(id);
  if (!menu) notFound();
  const timeZone = timeZoneOf(me);
  const fmt = me.profile?.dateFormat ?? "dd/mm/yyyy";
  const today = todayIn(timeZone);
  const changes = Object.values(menu.published.marks).reduce((n, m) => n + Object.keys(m).length, 0);
  return (
    <>
      <BackLink href="/care/weekly-menu" label="Weekly Menu" />
      <div className="mb-[22px] flex flex-wrap items-start justify-between gap-3 pr-28">
        <div>
          <h1 className="text-2xl font-medium">
            {menu.educatorName} · {weekTitle(menu.weekStart)}
          </h1>
          <p className="mt-1 text-nq-ink2">
            As parents read it.
            {menu.publishedAt && ` Last published ${formatDateTime(menu.publishedAt, fmt, timeZone)}.`}
            {changes > 0 && ` ${changes} meal${changes === 1 ? "" : "s"} changed during the week.`}
          </p>
        </div>
        <PrintMenuButton
          menu={menu.published}
          weekStart={menu.weekStart}
          serviceName={me.service?.name ?? ""}
          educatorName={menu.educatorName}
          publishedOn={menu.publishedAt ? formatDateTime(menu.publishedAt, fmt, timeZone) : ""}
        />
      </div>
      <MenuRead menu={menu.published} weekStart={menu.weekStart} todayDay={todayDayIn(menu.weekStart, today)} />
    </>
  );
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <MenuPage params={params} />
    </Suspense>
  );
}
