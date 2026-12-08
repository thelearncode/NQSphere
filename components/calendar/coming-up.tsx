import Link from "next/link";
import { getCurrentUser, timeZoneOf } from "@/lib/auth/current-user";
import { addDays, dayNumber, monthShort } from "@/lib/calendar/days";
import { getMyCalendar } from "@/lib/calendar/engine";
import { todayIn } from "@/lib/time-zones";
import { MENU_ICONS } from "@/components/app-shell/icons";
import { Panel, SectionLabel } from "@/components/app-shell/page-parts";

/** The days Coming up looks ahead (today included). */
const DAYS_AHEAD = 10;
/** How many it shows; the rest is in the calendar. */
const ON_HOME = 6;

/**
 * Coming up on the right of Home: what has a date in the next 10 days, from the calendar (docs/base-menu-basico.md).
 * What has already passed is not here: if it needs doing, it is in To do. Each row opens the calendar on its day.
 */
export async function ComingUp() {
  const user = await getCurrentUser();
  const today = todayIn(timeZoneOf(user));
  const last = addDays(today, DAYS_AHEAD - 1);
  const { entries, failed } = await getMyCalendar();
  const next = entries.filter((e) => e.date >= today && e.date <= last);

  return (
    <>
      <SectionLabel label="Coming up" note={`next ${DAYS_AHEAD} days`} className="mt-[22px]" />
      <Panel>
        {next.length === 0 ? (
          <p className="py-[18px] text-center text-nq-ink2">Nothing in the next {DAYS_AHEAD} days</p>
        ) : (
          next.slice(0, ON_HOME).map((e) => {
            const Icon = MENU_ICONS[e.entryIcon];
            return (
              <Link
                key={e.id}
                href={`/calendar?date=${e.date}`}
                className="flex items-start gap-3 border-t border-nq-line py-[11px] first:border-t-0 first:pt-0.5 hover:bg-nq-hover/50"
              >
                <span className="w-10 shrink-0 rounded-lg border border-nq-line py-[3px] text-center leading-tight">
                  <b className="block text-[15px] font-medium">{dayNumber(e.date)}</b>
                  <span className="text-[10px] uppercase text-nq-ink3">{monthShort(e.date)}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{e.title}</span>
                  <span className="mt-[3px] inline-flex items-center gap-[3px] text-[11px] text-nq-ink3">
                    <Icon className="size-[13px]" strokeWidth={1.75} />
                    {e.entryLabel}
                  </span>
                </span>
              </Link>
            );
          })
        )}
        {next.length > ON_HOME && (
          <div className="mt-1 border-t border-nq-line pt-3">
            <Link href="/calendar" className="text-[13px] text-nq-acc hover:underline">
              Open the calendar ({next.length} in the next {DAYS_AHEAD} days)
            </Link>
          </div>
        )}
        {failed.length > 0 && (
          <p className="mt-2 text-xs text-nq-bad">Could not read the dates of {failed.join(", ")}. Try again later.</p>
        )}
      </Panel>
    </>
  );
}

/** While the calendar is read. */
export function ComingUpLoading() {
  return (
    <>
      <SectionLabel label="Coming up" note={`next ${DAYS_AHEAD} days`} className="mt-[22px]" />
      <Panel>
        <p className="py-[18px] text-center text-[13px] text-nq-ink3">Loading...</p>
      </Panel>
    </>
  );
}
