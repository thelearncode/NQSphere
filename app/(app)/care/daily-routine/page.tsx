import { Suspense } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth, requireAuth, timeZoneOf, type CurrentUser } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import { todayIn } from "@/lib/time-zones";
import { isIsoDay } from "@/lib/calendar/days";
import { myRoleCodes } from "@/lib/chat/read";
import { isEducator } from "@/lib/weekly-menu/read";
import { EducatorTop } from "@/components/people/educator-top";
import { PageLoading, PageTitle, Panel, Pill, SectionLabel } from "@/components/app-shell/page-parts";
import { DataList } from "@/components/list/data-list";
import { RoutineBoard } from "@/components/daily-routine/board";
import { ParentTimeline } from "@/components/daily-routine/timeline";
import { DayNav, SectionBadge } from "@/components/daily-routine/parts";
import { allSections, routineSections, UUID_RE } from "@/lib/daily-routine/model";
import { mealsOfService, menuStart, needsOf, plannedOn, readBoard, readParentDay, readStaffDays, routineDesign } from "@/lib/daily-routine/read";

// Care -> Daily Routine (docs/base-daily-routine.md, NQSphere 10/12/2026; mockup nqsphere-care-daily-routine.html). One
// entry for every role:
//   - the educator: her board of the day (#educator);
//   - the coordinator and who manages the team: the days of the children they see (#coordinator), each opening the
//     same board (?educator=<id>&day=YYYY-MM-DD, #coordinator-day); one who also educates reaches it with ?view=all;
//   - the parent: the day of her child (#parent), ?child=<id>.
// ?day=YYYY-MM-DD opens a day (never ahead of today). ?child=<id> comes from the button of a child: for the staff it is
// the list of that child's days.

type Search = { day?: string; educator?: string; child?: string; view?: string };

/** One choice of a few, each a link (the children of a parent, the educators of a coordinator). */
function Chips({ items, current }: { items: { id: string; label: string; href: string }[]; current: string }) {
  return (
    <div className="mb-3 flex flex-wrap gap-1.5">
      {items.map((i) => (
        <Link
          key={i.id}
          href={i.href}
          className={
            i.id === current
              ? "rounded-full bg-nq-ink px-3 py-1 text-[13px] text-white"
              : "rounded-full border border-nq-line bg-white px-3 py-1 text-[13px] hover:bg-nq-page"
          }
        >
          {i.label}
        </Link>
      ))}
    </div>
  );
}

const uuid = (v: string | undefined) => (v && UUID_RE.test(v) ? v : undefined);

function query(params: Record<string, string | undefined>) {
  const q = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => Boolean(e[1])));
  const s = q.toString();
  return `/care/daily-routine${s ? `?${s}` : ""}`;
}

async function BoardView({
  me,
  educatorId,
  day,
  today,
  coordinates = false,
}: {
  me: CurrentUser;
  educatorId: string;
  day: string;
  today: string;
  /** Her own board, and she also looks after other educators: a way to their days. */
  coordinates?: boolean;
}) {
  const serviceId = me.service?.id ?? "";
  const own = educatorId === me.id;
  const [board, design, meals, planned, change, staff] = await Promise.all([
    readBoard(me, educatorId, day),
    routineDesign(serviceId),
    mealsOfService(serviceId),
    plannedOn(educatorId, day),
    // "Change menu": only the educator, on her board of today (her Weekly Menu, hers to write).
    own && day === today && hasAuth(me, AUTH.CARE_WEEKLY_MENU) ? menuStart(educatorId, day) : Promise.resolve(null),
    own ? Promise.resolve([]) : readStaffDays(me, today),
  ]);
  const needs = await needsOf(board.children.map((c) => c.id));
  const educators = new Map(staff.map((r) => [r.educatorId, r.educatorName]));
  educators.set(educatorId, board.educatorName);
  return (
    <>
      <PageTitle
        title="Daily Routine"
        subtitle={own ? "What each child does during the day. Parents see it as you add it." : `The board of ${board.educatorName}.`}
      />
      {(!own || coordinates) && (
        <Link href={query({ view: "all" })} className="mb-3 inline-block text-[13px] text-nq-acc hover:underline">
          {own ? "Days of my team" : "← All days"}
        </Link>
      )}
      {!own && educators.size > 1 && (
        <Chips
          current={educatorId}
          items={[...educators]
            .sort((a, b) => a[1].localeCompare(b[1]))
            .map(([id, label]) => ({ id, label, href: query({ educator: id, day: day === today ? undefined : day }) }))}
        />
      )}
      <div className="mb-4">
        <DayNav
          day={day}
          today={today}
          written={board.written}
          who={{ educatorId }}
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
        needs={needs}
        menuStart={change}
        today={today}
        timeZone={timeZoneOf(me)}
      />
    </>
  );
}

/** `back`: the person came from somewhere else in Daily Routine (a child's button, her own board). */
async function StaffDays({ me, today, child, back = false }: { me: CurrentUser; today: string; child: string | undefined; back?: boolean }) {
  const timeZone = timeZoneOf(me);
  const fmt = me.profile?.dateFormat ?? "dd/mm/yyyy";
  const [rows, design] = await Promise.all([readStaffDays(me, today, child), routineDesign(me.service?.id ?? "")]);
  const named = new Map(allSections(design).map((s) => [s.key, s]));
  const childName = child ? rows[0]?.childName : undefined;
  return (
    <>
      <PageTitle
        title="Daily Routine"
        subtitle={
          child
            ? `Every day written for ${childName ?? "this child"}. Open one to see the board of that day.`
            : "The days of the children you look after. Open one to see the educator's board of that day."
        }
      />
      {(child || back) && (
        <Link href={query({})} className="mb-3 inline-block text-[13px] text-nq-acc hover:underline">
          ← Daily Routine
        </Link>
      )}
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
        rows={rows.map((r) => {
          const href = query({ educator: r.educatorId === me.id ? undefined : r.educatorId, day: r.day });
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
      <p className="mt-3 text-xs text-nq-ink3">
        {child ? "The last 200 days written." : "The last 30 days. One row per child and day they were here."}
      </p>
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
  const name = data.child.firstName;
  return (
    <>
      <PageTitle
        title="Daily Routine"
        subtitle={data.educatorName ? `${name}'s day with ${data.educatorName}.` : `What ${name} did during the day.`}
      />
      {data.children.length > 1 && (
        <Chips current={data.child.id} items={data.children.map((c) => ({ id: c.id, label: c.firstName, href: query({ child: c.id, day }) }))} />
      )}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <DayNav
          day={day}
          today={today}
          written={data.past.filter((p) => p.childId === data.child.id).map((p) => p.day)}
          who={{ childId: data.child.id }}
          link={{ base: "/care/daily-routine", child: data.child.id }}
        />
      </div>
      <ParentTimeline
        key={`${data.child.id}:${day}`}
        entries={data.entries}
        sections={allSections(design)}
        details={data.row?.details ?? {}}
        meals={meals.names}
        planned={data.planned}
      />
      <div className="mt-6">
        <SectionLabel label="Past days" />
        <DataList
          id="daily-routine-past"
          noun={["day", "days"]}
          empty="Nothing written yet."
          columns={[
            { key: "day", label: "Day", type: "date" },
            { key: "child", label: "Child" },
            { key: "entries", label: "Entries", type: "number" },
            { key: "open", label: "", className: "w-10" },
          ]}
          rows={data.past.map((p) => {
            const href = query({ child: p.childId, day: p.day });
            const text = formatDate(p.day, fmt, timeZone);
            const who = data.children.find((c) => c.id === p.childId)?.firstName ?? "";
            return {
              id: `${p.childId}:${p.day}`,
              cells: {
                day: {
                  value: p.day,
                  text,
                  show: (
                    <span className="flex items-center gap-2">
                      <Link href={href} className={p.day === day && p.childId === data.child.id ? "font-semibold" : "font-medium"}>
                        {text}
                      </Link>
                      {p.day === today && <Pill tone="accent">Today</Pill>}
                    </span>
                  ),
                },
                child: { value: who },
                entries: { value: p.entries },
                open: {
                  show: (
                    <Link href={href} aria-label={`Open ${text}`} className="text-nq-ink3">
                      <ChevronRight className="size-4" strokeWidth={1.75} />
                    </Link>
                  ),
                },
              },
            };
          })}
        />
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
  // The list of days: of one child (their button), or of the team for who also has her own board.
  if (child && !educator && !params.day) return <StaffDays me={me} today={today} child={child} />;
  if (params.view === "all") return <StaffDays me={me} today={today} child={undefined} back={await isEducator(me.id)} />;
  if (educator) {
    return (
      <>
        <EducatorTop me={me} educatorId={educator} current="daily-routine" />
        <BoardView me={me} educatorId={educator} day={day} today={today} />
      </>
    );
  }
  if (await isEducator(me.id)) {
    const coordinates = codes.includes("COORDINATOR") || codes.includes("SERVICE_ADMIN");
    return <BoardView me={me} educatorId={me.id} day={day} today={today} coordinates={coordinates} />;
  }
  return <StaffDays me={me} today={today} child={undefined} />;
}

export default function Page({ searchParams }: { searchParams: Promise<Search> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <DailyRoutinePage searchParams={searchParams} />
    </Suspense>
  );
}
