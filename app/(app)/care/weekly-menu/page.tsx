import { Suspense } from "react";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth, timeZoneOf, type CurrentUser } from "@/lib/auth/current-user";
import { formatDate, formatDateTime } from "@/lib/date-format";
import { todayIn } from "@/lib/time-zones";
import { mondayOf, weekTitle } from "@/lib/calendar/days";
import { readAnswersOf } from "@/lib/forms/records";
import { careDaysOf, mealsOf, weekContent, weekFrom } from "@/lib/weekly-menu/model";
import { isEducator, readMyWeek, readStaffRows } from "@/lib/weekly-menu/read";
import { PageLoading, PageTitle } from "@/components/app-shell/page-parts";
import { StaffMenuList } from "@/components/weekly-menu/staff-menu-list";
import { MenuEditor } from "@/components/weekly-menu/menu-editor";

// Care -> Weekly Menu (docs/base-weekly-menu.md, NQSphere 10/12/2026; mockup nqsphere-care-weekly-menu.html). One
// entry for every role: the educator writes her menu (#educator); the coordinator and who manages the team read the menus
// of the educators they see (#coordinator). ?week=YYYY-MM-DD opens a week; ?educator=<id> lists one educator.

type Search = { week?: string; educator?: string };

async function EducatorMenu({ me, week }: { me: CurrentUser; week: string | undefined }) {
  const timeZone = timeZoneOf(me);
  const today = todayIn(timeZone);
  const weekStart = weekFrom(week, today);
  const [data, profile] = await Promise.all([readMyWeek(me, weekStart), readAnswersOf("team_member", [me.id])]);
  const fmt = me.profile?.dateFormat ?? "dd/mm/yyyy";
  return (
    <>
      <PageTitle title="Weekly Menu" subtitle="What you offer each day. Parents see it once you publish." />
      <MenuEditor
        key={weekStart}
        weekStart={weekStart}
        today={today}
        meals={mealsOf(data.design)}
        weekForm={weekContent(data.design)}
        initial={data.draft}
        published={data.published}
        publishedOn={data.publishedAt ? formatDate(data.publishedAt, fmt, timeZone) : null}
        careDays={careDaysOf(profile.get(me.id))}
        others={data.others}
        serviceId={me.service?.id ?? ""}
        serviceName={me.service?.name ?? ""}
        educatorName={me.profile?.fullName ?? ""}
      />
    </>
  );
}

async function StaffMenus({ me, educator }: { me: CurrentUser; educator: string | undefined }) {
  const timeZone = timeZoneOf(me);
  const today = todayIn(timeZone);
  const thisWeek = mondayOf(today);
  const rows = await readStaffRows(me, today, educator);
  const fmt = me.profile?.dateFormat ?? "dd/mm/yyyy";
  return (
    <>
      <PageTitle
        title="Weekly Menu"
        subtitle="The menus of the educators you look after, as parents read them. A draft is the educator's own and is not shown."
      />
      <StaffMenuList
        rows={rows.map((r) => ({
          ...r,
          weekTitle: weekTitle(r.weekStart),
          thisWeek: r.weekStart === thisWeek,
          publishedDay: r.publishedAt ? todayIn(timeZone, new Date(r.publishedAt)) : null,
          publishedShow: r.publishedAt ? formatDate(r.publishedAt, fmt, timeZone) : "",
          publishedText: r.publishedAt ? formatDateTime(r.publishedAt, fmt, timeZone) : "",
        }))}
      />
      <p className="mt-3 text-xs text-nq-ink3">
        The published weeks of the last 12 weeks and the ones ahead. For this week, also a Not published row for each
        educator who has not published it. Changes on the day: meals changed on their own day, which parents saw marked.
      </p>
    </>
  );
}

async function WeeklyMenuPage({ searchParams }: { searchParams: Promise<Search> }) {
  const me = await requireAuth(AUTH.CARE_WEEKLY_MENU);
  const { week, educator } = await searchParams;
  if (await isEducator(me.id)) return <EducatorMenu me={me} week={week} />;
  return <StaffMenus me={me} educator={educator && /^[0-9a-f-]{36}$/i.test(educator) ? educator : undefined} />;
}

export default function Page({ searchParams }: { searchParams: Promise<Search> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <WeeklyMenuPage searchParams={searchParams} />
    </Suspense>
  );
}
