import { Suspense } from "react";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth, timeZoneOf, type CurrentUser } from "@/lib/auth/current-user";
import { formatDate, formatDateTime } from "@/lib/date-format";
import { todayIn } from "@/lib/time-zones";
import { mondayOf, weekTitle } from "@/lib/calendar/days";
import { readAnswersOf } from "@/lib/forms/records";
import { careDaysOf, mealsOf, todayDayIn, weekContent, weekFrom } from "@/lib/weekly-menu/model";
import { isEducator, readMyWeek, readParentMenus, readSharedMenus, readStaffRows, type ParentMenu } from "@/lib/weekly-menu/read";
import { readFoodNeeds } from "@/lib/weekly-menu/food";
import { DietaryGuidelinesLink, HealthyEatingGuide } from "@/components/weekly-menu/dietary-guidelines";
import { FoodNeeds } from "@/components/weekly-menu/food-needs";
import { myRoleCodes } from "@/lib/chat/read";
import { EducatorTop } from "@/components/people/educator-top";
import { PageLoading, PageTitle } from "@/components/app-shell/page-parts";
import { StaffMenuList } from "@/components/weekly-menu/staff-menu-list";
import { MenuEditor } from "@/components/weekly-menu/menu-editor";
import { MenuRead } from "@/components/weekly-menu/menu-read";
import { WeekNav } from "@/components/weekly-menu/week-nav";

// Care -> Weekly Menu (docs/base-weekly-menu.md, NQSphere 10/12/2026; mockup nqsphere-care-weekly-menu.html). One
// entry for every role: the educator writes her menu (#educator); the coordinator and who manages the team read the menus
// of the educators they see (#coordinator); the parent reads what the educators of her children published (#parent), and
// the assistant and the relief what the educators they work with published.
// ?week=YYYY-MM-DD opens a week; ?educator=<id> lists one educator.

type Search = { week?: string; educator?: string };

async function EducatorMenu({ me, week }: { me: CurrentUser; week: string | undefined }) {
  const timeZone = timeZoneOf(me);
  const today = todayIn(timeZone);
  const weekStart = weekFrom(week, today);
  const [data, profile, needs, shared] = await Promise.all([
    readMyWeek(me, weekStart),
    readAnswersOf("team_member", [me.id]),
    readFoodNeeds(me.id, today),
    // The educators she covers as a relief (nothing before that database update).
    readSharedMenus(weekStart),
  ]);
  const todayDay = todayDayIn(weekStart, today);
  const fmt = me.profile?.dateFormat ?? "dd/mm/yyyy";
  return (
    <>
      <PageTitle title="Weekly Menu" subtitle="What you offer each day. Parents see it once you publish." />
      <FoodNeeds needs={needs} />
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
      {shared && shared.length > 0 && (
        <div className="mt-8">
          <h2 className="mb-3 text-lg font-medium">Menus of the educators you work with</h2>
          <MenuSections menus={shared} weekStart={weekStart} todayDay={todayDay} named />
        </div>
      )}
      <HealthyEatingGuide />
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
        educator who has not published it. Changes in the week: meals changed once the week had started, which parents saw marked.
      </p>
    </>
  );
}

/** One section per educator, as parents read the menu. `named`: with her name on top. */
function MenuSections({ menus, weekStart, todayDay, named }: { menus: ParentMenu[]; weekStart: string; todayDay: number | null; named: boolean }) {
  return menus.map((m) => (
    <section key={m.educatorId} className="mb-6">
      {named && (
        <h2 className="mb-2 font-medium">
          {m.educatorName}
          {m.children.length > 0 && ` · ${m.children.join(" and ")}`}
        </h2>
      )}
      {m.published ? (
        <MenuRead menu={m.published} weekStart={weekStart} todayDay={todayDay} />
      ) : (
        <p className="rounded-[14px] border border-nq-line bg-white px-5 py-4 text-[13px] text-nq-ink3">
          {m.educatorName} has not published the menu for this week yet.
        </p>
      )}
    </section>
  ));
}

/** The menu to read: the parent (the educators of her children), the assistant (the educators she works with). */
async function ReadMenus({ me, week, parent, assistant }: { me: CurrentUser; week: string | undefined; parent: boolean; assistant: boolean }) {
  const today = todayIn(timeZoneOf(me));
  const weekStart = weekFrom(week, today);
  const [ofChildren, shared] = await Promise.all([
    parent ? readParentMenus(weekStart) : [],
    assistant ? readSharedMenus(weekStart) : [],
  ]);
  // An assistant who is also a parent: each educator once.
  const menus = [...ofChildren, ...(shared ?? []).filter((m) => !ofChildren.some((c) => c.educatorId === m.educatorId))];
  const todayDay = todayDayIn(weekStart, today);
  const one = menus.length === 1 ? menus[0] : null;
  const subtitle = one?.children.length
    ? `What ${one.educatorName} offers ${one.children.join(" and ")} each day.`
    : one
      ? `What ${one.educatorName} offers each day, as parents read it.`
      : parent
        ? "What your children are offered each day."
        : "What the educators you work with offer each day, as parents read it.";
  return (
    <>
      <PageTitle title="Weekly Menu" subtitle={subtitle} />
      {shared === null && (
        <p className="mb-3 text-[13px] text-nq-ink3">The menus of your educators are not set up yet: the database update is missing.</p>
      )}
      {menus.length === 0 ? (
        <p className="text-[13px] text-nq-ink3">
          {parent ? "There are no children linked to you yet." : "You are not working with an educator at the moment."}
        </p>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <WeekNav weekStart={weekStart} current={todayDay !== null} />
            <span className="ml-auto">
              <DietaryGuidelinesLink />
            </span>
          </div>
          <MenuSections menus={menus} weekStart={weekStart} todayDay={todayDay} named={!one} />
          <HealthyEatingGuide />
        </>
      )}
    </>
  );
}

async function WeeklyMenuPage({ searchParams }: { searchParams: Promise<Search> }) {
  const me = await requireAuth(AUTH.CARE_WEEKLY_MENU);
  const { week, educator } = await searchParams;
  const only = educator && /^[0-9a-f-]{36}$/i.test(educator) ? educator : undefined;
  const [codes, writes] = await Promise.all([myRoleCodes(me), isEducator(me.id)]);
  // Her own editor, unless she opened the menus of another educator from her file.
  if (writes && (!only || only === me.id)) return <EducatorMenu me={me} week={week} />;
  if (!writes && codes.length > 0 && codes.every((c) => c === "PARENT" || c === "ASSISTANT")) {
    return <ReadMenus me={me} week={week} parent={codes.includes("PARENT")} assistant={codes.includes("ASSISTANT")} />;
  }
  return (
    <>
      {only && <EducatorTop me={me} educatorId={only} current="weekly-menu" />}
      <StaffMenus me={me} educator={only} />
    </>
  );
}

export default function Page({ searchParams }: { searchParams: Promise<Search> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <WeeklyMenuPage searchParams={searchParams} />
    </Suspense>
  );
}
