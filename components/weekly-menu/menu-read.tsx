import { dayNumber, monthShort } from "@/lib/calendar/days";
import { cn } from "@/lib/utils";
import { careDaysIn, dateOfDay, DAY_NAMES, type MenuPublished } from "@/lib/weekly-menu/model";

// The Weekly Menu as the parents read it (docs/base-weekly-menu.md): "This week" above, the days in ONE row (Irene,
// 20/11/2026), today in dark sage, and a meal changed on its own day marked (Changed, Added, Removed) with what was
// planned. The same for the coordinator, the window before publishing a change of today, and (later) the parents.
// No hooks: it works in server and client components.

export const SAGE = "bg-[#DCE5D8] text-[#4F6B44]";
export const SAGE_DARK = "bg-[#4F6B44] text-white";

export function WeekAnswers({ items }: { items: { label: string; text: string }[] }) {
  if (items.length === 0) return null;
  return (
    <div className="mb-3 grid gap-x-6 gap-y-2 rounded-[14px] border border-nq-line bg-white px-5 py-3 text-[13px] sm:grid-cols-2">
      {items.map((w) => (
        <div key={w.label} className="min-w-0">
          <p className="text-nq-ink3">{w.label}</p>
          <p className="whitespace-pre-line">{w.text}</p>
        </div>
      ))}
    </div>
  );
}

/** One meal as the parents read it, with its mark when it was changed on its own day. */
function Meal({ label, text, planned, marked }: { label: string; text: string; planned: string | null; marked: boolean }) {
  const what = !marked ? null : planned === null ? "Added" : !text ? "Removed" : "Changed";
  return (
    <div className={cn("border-t border-nq-line px-3.5 py-2 text-[13px]", marked && "bg-[#FFF6D6]")}>
      <p className="mb-0.5 text-[11px] text-nq-ink3">
        {label}
        {what && <span className="ml-1.5 rounded bg-nq-warnbg px-1.5 py-px text-[11px] text-nq-warn">{what}</span>}
      </p>
      {text ? <p className="whitespace-pre-line">{text}</p> : <p className="text-nq-ink3">Not offered today</p>}
      {marked && planned && (
        <p className="mt-0.5 text-xs text-nq-ink3">
          Planned: <s>{planned}</s>
        </p>
      )}
    </div>
  );
}

export function DayCard({ menu, day, weekStart, today }: { menu: MenuPublished; day: number; weekStart: string; today: boolean }) {
  const date = dateOfDay(weekStart, day);
  const noCare = menu.noCare.includes(day);
  const row = menu.cells[String(day)] ?? {};
  const marks = menu.marks[String(day)] ?? {};
  const keys = [...menu.meals, ...Object.keys(marks).filter((k) => !menu.meals.includes(k))];
  const shown = keys.filter((k) => row[k] || marks[k]);
  return (
    <div className={cn("min-w-0 overflow-hidden rounded-xl border bg-white", today ? "border-[#4F6B44]" : "border-nq-line")}>
      <p className={cn("px-3.5 py-2 font-medium", today ? SAGE_DARK : SAGE)}>
        {DAY_NAMES[day - 1]}
        {today && " · today"}
        <span className="ml-1.5 text-xs font-normal">
          {dayNumber(date)} {monthShort(date)}
        </span>
      </p>
      {noCare ? (
        <p className="px-3.5 py-3 text-[13px] text-nq-ink3">No care this day</p>
      ) : shown.length === 0 ? (
        <p className="px-3.5 py-3 text-[13px] text-nq-ink3">Nothing planned</p>
      ) : (
        shown.map((k) => (
          <Meal key={k} label={menu.labels[k] ?? k} text={row[k] ?? ""} planned={marks[k]?.planned ?? null} marked={Boolean(marks[k])} />
        ))
      )}
    </div>
  );
}

/** The whole week. `todayDay`: today's day number when the week is the current one. */
export function MenuRead({ menu, weekStart, todayDay }: { menu: MenuPublished; weekStart: string; todayDay: number | null }) {
  // Saturday and Sunday only when they have care (decided in riskcare: "a los padres solo les salen si tienen comidas").
  const days = menu.days.filter((d) => d <= 5 || careDaysIn(menu).includes(d));
  return (
    <>
      <WeekAnswers items={menu.weekView} />
      <div className="overflow-x-auto pb-1">
        <div className="grid min-w-[760px] gap-2.5" style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}>
          {days.map((d) => (
            <DayCard key={d} menu={menu} day={d} weekStart={weekStart} today={d === todayDay} />
          ))}
        </div>
      </div>
    </>
  );
}
