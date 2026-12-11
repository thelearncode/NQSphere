import { Suspense } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth, timeZoneOf, type CurrentUser } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import { todayIn } from "@/lib/time-zones";
import { dayTitle, isIsoDay } from "@/lib/calendar/days";
import { myRoleCodes } from "@/lib/chat/read";
import { isEducator } from "@/lib/weekly-menu/read";
import { PageLoading, PageTitle, Panel, Pill, SectionLabel } from "@/components/app-shell/page-parts";
import { DataList } from "@/components/list/data-list";
import { RoutineBoard } from "@/components/daily-routine/board";
import { ParentTimeline } from "@/components/daily-routine/timeline";
import { DayNav, SectionBadge } from "@/components/daily-routine/parts";
import { allSections, routineSections, UUID_RE } from "@/lib/daily-routine/model";
import { mealsOfService, plannedOn, readBoard, readParentDay, readStaffDays, routineDesign } from "@/lib/daily-routine/read";

// Care -> Daily Routine (docs/base-daily-routine.md, NQSphere 10/12/2026; mockup nqsphere-care-daily-routine.html). One
// entry for every role:
//   - the educator: her board of the day (#educator);
//   - the coordinator and who manages the team: the days of the children they see (#coordinator), each opening the
//     same board (?educator=<id>&day=YYYY-MM-DD, #coordinator-day);
//   - the parent: the day of her child (#parent), ?child=<id>.
// ?day=YYYY-MM-DD opens a day (never ahead of today). ?child=<id> comes from the buttons of a child.

type Search = { day?: string; educator?: string; child?: string };

const uuid = (v: string | undefined) => (v && UUID_RE.test(v) ? v : undefined);

function query(params: Record<string, string | undefined>) {
  const q = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => Boolean(e[1])));
  const s = q.toString();
  return `/care/daily-routine${s ? `?${s}` : ""}`;
}

async function BoardView({ me, educatorId, day, today }: { me: CurrentUser; educatorId: string; day: string; today: string }) {
  const serviceId = me.service?.id ?? "";
  const [board, design, meals, planned] = await Promise.all([
    readBoard(me, educatorId, day),
    routineDesign(serviceId),
    mealsOfService(serviceId),
    plannedOn(educatorId, day),
  ]);
  const own = educatorId === me.id;
  return (
    <>
      <PageTitle
        title="Daily Routine"
        subtitle={own ? "What each child does during the day. Parents see it as you add it." : `The board of ${board.educatorName}.`}
      />
      {!own && (
        <Link href={query({})} className="mb-3 inline-block text-[13px] text-nq-acc hover:underline">
          ← All days
        </Link>
      )}
      <div className="mb-4">
        <DayNav
          day={day}
          today={today}
          written={board.written}
          link={{ base: "/care/daily-routine", educator: own ? undefined : educatorId }}
        />
      </div>
      <RoutineBoard
        key={`${educatorId}:${day}`}
        board={board}
        sections={routineSections(design)}
        named={allSections(design)}
        meals={meals}
        planned={planned}
        today={today}
        timeZone={timeZoneOf(me)}
      />
    </>
  );
}

async function StaffDays({ me, today, child }: { me: CurrentUser; today: string; child: string | undefined }) {
  const timeZone = timeZoneOf(me);
  const fmt = me.profile?.dateFormat ?? "dd/mm/yyyy";
  const [rows, design] = await Promise.all([readStaffDays(me, today), routineDesign(me.service?.id ?? "")]);
  const named = new Map(allSections(design).map((s) => [s.key, s]));
  const shown = child ? rows.filter((r) => r.childId === child) : rows;
  return (
    <>
      <PageTitle title="Daily Routine" subtitle="The days of the children you look after. Open one to see the educator's board of that day." />
      <DataList
        id="daily-routine"
        noun={["day", "days"]}
        empty="No days yet. They appear here when an educator marks who's here."
        columns={[
          { key: "day", label: "Day", type: "date" },
          { key: "child", label: "Child" },
          { key: "educator", label: "Educator" },
          { key: "entries", label: "Entries", type: "number" },
          { key: "last", label: "Last entry" },
          { key: "open", label: "", className: "w-10" },
        ]}
        rows={shown.map((r) => {
          const href = query({ educator: r.educatorId, day: r.day });
          const last = r.lastSection ? named.get(r.lastSection) : undefined;
          const lastText = r.lastAt ? `${r.lastAt} ${last?.short ?? r.lastSection ?? ""}`.trim() : "";
          return {
            id: `${r.childId}:${r.day}`,
            cells: {
              day: {
                value: r.day,
                text: formatDate(r.day, fmt, timeZone),
                show: (
                  <span className="flex items-center gap-2">
                    <Link href={href} className="font-medium">
                      {formatDate(r.day, fmt, timeZone)}
                    </Link>
                    {r.day === today && <Pill tone="accent">Today</Pill>}
                  </span>
                ),
              },
              child: { value: r.childName },
              educator: { value: r.educatorName },
              entries: { value: r.entries, show: r.entries ? r.entries : <span className="text-nq-ink3">0</span> },
              last: {
                value: lastText || null,
                show: lastText ? (
                  <span className="flex items-center gap-2">
                    {last && <SectionBadge section={last} size="sm" />}
                    {lastText}
                  </span>
                ) : (
                  <span className="text-nq-ink3">—</span>
                ),
              },
              open: {
                show: (
                  <Link href={href} aria-label={`Open the board of ${r.educatorName}`} className="text-nq-ink3">
                    <ChevronRight className="size-4" strokeWidth={1.75} />
                  </Link>
                ),
              },
            },
          };
        })}
      />
      <p className="mt-3 text-xs text-nq-ink3">The last 30 days. One row per child and day they were here.</p>
    </>
  );
}

async function ParentView({ me, day, today, child }: { me: CurrentUser; day: string; today: string; child: string | undefined }) {
  const timeZone = timeZoneOf(me);
  const fmt = me.profile?.dateFormat ?? "dd/mm/yyyy";
  const [data, design, meals] = await Promise.all([
    readParentDay(child, day),
    routineDesign(me.service?.id ?? ""),
    mealsOfService(me.service?.id ?? ""),
  ]);
  if (!data) {
    return (
      <>
        <PageTitle title="Daily Routine" />
        <Panel>
          <p className="text-[13px] text-nq-ink3">There are no children linked to you yet.</p>
        </Panel>
      </>
    );
  }
  const name = `${data.child.firstName}`;
  return (
    <>
      <PageTitle title="Daily Routine" subtitle={`What ${name} did during the day.`} />
      {data.children.length > 1 && (
        <div className="mb-3 flex flex-wrap gap-1.5">
          {data.children.map((c) => (
            <Link
              key={c.id}
              href={query({ child: c.id, day })}
              className={
                c.id === data.child.id
                  ? "rounded-full bg-nq-ink px-3 py-1 text-[13px] text-white"
                  : "rounded-full border border-nq-line bg-white px-3 py-1 text-[13px] hover:bg-nq-page"
              }
            >
              {c.firstName}
            </Link>
          ))}
        </div>
      )}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <DayNav
          day={day}
          today={today}
          written={data.past.map((p) => p.day)}
          link={{ base: "/care/daily-routine", child: data.child.id }}
        />
        {data.educatorName && <span className="text-[13px] text-nq-ink2">With {data.educatorName}</span>}
      </div>
      <div className="grid gap-4 xl:grid-cols-[1fr_220px]">
        <ParentTimeline
          entries={data.entries}
          sections={allSections(design)}
          details={data.row?.details ?? {}}
          meals={meals.names}
        />
        <div>
          <SectionLabel label="Other days" />
          <Panel className="px-0 py-1">
            {data.past.length === 0 ? (
              <p className="px-5 py-3 text-[13px] text-nq-ink3">None yet.</p>
            ) : (
              <ul>
                {data.past.slice(0, 20).map((p) => (
                  <li key={p.day}>
                    <Link
                      href={query({ child: data.child.id, day: p.day })}
                      className={`flex items-center justify-between px-5 py-1.5 text-[13px] hover:bg-nq-page ${p.day === day ? "font-medium" : ""}`}
                    >
                      <span>{p.day === today ? "Today" : dayTitle(p.day)}</span>
                      <span className="text-xs text-nq-ink3">{p.entries}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <p className="mt-2 text-xs text-nq-ink3">{formatDate(day, fmt, timeZone)}</p>
        </div>
      </div>
    </>
  );
}

async function DailyRoutinePage({ searchParams }: { searchParams: Promise<Search> }) {
  const me = await requireAuth(AUTH.CARE_DAILY_ROUTINE);
  const params = await searchParams;
  const today = todayIn(timeZoneOf(me));
  const day = isIsoDay(params.day) && params.day <= today ? params.day : today;
  const child = uuid(params.child);
  const codes = await myRoleCodes(me);
  if (codes.length > 0 && codes.every((c) => c === "PARENT")) return <ParentView me={me} day={day} today={today} child={child} />;
  const educator = uuid(params.educator);
  if (educator) return <BoardView me={me} educatorId={educator} day={day} today={today} />;
  if (await isEducator(me.id)) return <BoardView me={me} educatorId={me.id} day={day} today={today} />;
  return <StaffDays me={me} today={today} child={child} />;
}

export default function Page({ searchParams }: { searchParams: Promise<Search> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <DailyRoutinePage searchParams={searchParams} />
    </Suspense>
  );
}
