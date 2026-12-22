import Link from "next/link";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth, timeZoneOf, type CurrentUser } from "@/lib/auth/current-user";
import { todayIn } from "@/lib/time-zones";
import { allSections, detailsText } from "@/lib/daily-routine/model";
import { mealsOfService, readParentDay, routineDesign, type ParentDay } from "@/lib/daily-routine/read";
import { todayDayIn, weekFrom } from "@/lib/weekly-menu/model";
import { readParentMenus } from "@/lib/weekly-menu/read";
import { Panel, SectionLabel } from "@/components/app-shell/page-parts";
import { ParentTimeline } from "@/components/daily-routine/timeline";
import { MenuRead } from "@/components/weekly-menu/menu-read";

// Home of a parent (Irene, 22/12/2026: "tiene muy vacio todo"; docs/base-menu-basico.md): the day of each child, only
// when something is written for them today, and the menu of the week, only when the educator published it. The same
// pieces as Care -> Daily Routine and Care -> Weekly Menu.

/** The days of today of her children that have something written: an entry, or an answer of "The day". */
async function writtenToday(me: CurrentUser, today: string) {
  if (!hasAuth(me, AUTH.CARE_DAILY_ROUTINE)) return null;
  const first = await readParentDay(undefined, today);
  if (!first) return null;
  const others = first.children.filter((c) => c.id !== first.child.id);
  const days = [first, ...(await Promise.all(others.map((c) => readParentDay(c.id, today))))];
  const serviceId = me.service?.id ?? "";
  const [design, meals] = await Promise.all([routineDesign(serviceId), mealsOfService(serviceId)]);
  const sections = allSections(design);
  const written = days.filter(
    (d): d is ParentDay =>
      d !== null && (d.entries.length > 0 || sections.some((s) => s.how === "day" && detailsText(s, d.row?.details[s.key]))),
  );
  return { written, sections, meals: meals.names };
}

export async function ParentToday({ me }: { me: CurrentUser }) {
  const today = todayIn(timeZoneOf(me));
  const weekStart = weekFrom(undefined, today);
  const [routine, menus] = await Promise.all([
    writtenToday(me, today),
    hasAuth(me, AUTH.CARE_WEEKLY_MENU) ? readParentMenus(weekStart) : [],
  ]);
  const days = routine?.written ?? [];
  const published = menus.flatMap((m) => (m.published ? [{ ...m, published: m.published }] : []));

  if (days.length === 0 && published.length === 0) {
    return (
      <Panel>
        <p className="text-[13px] text-nq-ink3">Nothing from your educator yet. It will show here.</p>
      </Panel>
    );
  }
  return (
    <div className="space-y-6">
      {routine &&
        days.map((d) => (
          <section key={d.child.id}>
            <SectionLabel label={`${d.child.firstName}'s day`} />
            <ParentTimeline
              entries={d.entries}
              sections={routine.sections}
              details={d.row?.details ?? {}}
              meals={routine.meals}
              planned={d.planned}
            />
            <Link href={`/care/daily-routine?child=${d.child.id}`} className="mt-2 inline-block text-[13px] text-nq-acc hover:underline">
              Open Daily Routine
            </Link>
          </section>
        ))}
      {published.map((m) => (
        <section key={m.educatorId}>
          {/* With two educators, each menu says whose it is. */}
          <SectionLabel label={menus.length > 1 ? `Menu this week · ${m.educatorName}` : "Menu this week"} />
          <MenuRead menu={m.published} weekStart={weekStart} todayDay={todayDayIn(weekStart, today)} />
        </section>
      ))}
    </div>
  );
}
