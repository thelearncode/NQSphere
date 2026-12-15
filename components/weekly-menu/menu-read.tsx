import { dayNumber, monthShort } from "@/lib/calendar/days";
import { cn } from "@/lib/utils";
import { careDaysIn, dateOfDay, DAY_NAMES, type Mark, type MenuPublished } from "@/lib/weekly-menu/model";

// The Weekly Menu as the parents read it (docs/base-weekly-menu.md): "This week" above, the days in ONE row (Irene,
// 20/11/2026) and on a phone one under the other with today on top (Irene, 13/12/2026), today in dark sage, and a meal changed during the week marked with one line:
// "Changed from: …", "Removed: …" or "Added" (Irene, 13/12/2026). The same for the parents, the coordinator and the window before publishing a change.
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

/** What happened to a meal during the week, in one line (Irene, 13/12/2026: "cambiado de", nothing more): "Changed
 *  from: x", "Removed: x" or "Added". `text` = what parents read now. */
export function ChangeNote({ mark, text, className }: { mark: Mark; text: string; className?: string }) {
  return (
    <p className={cn("break-words text-nq-warn", className)}>
      {mark.before === null ? (
        "Added"
      ) : (
        <>
          {text ? "Changed from" : "Removed"}: <s className="text-nq-ink3">{mark.before}</s>
        </>
      )}
    </p>
  );
}

/** One meal as the parents read it, with its mark when it was changed during the week. */
function Meal({ label, text, mark }: { label: string; text: string; mark: Mark | undefined }) {
  return (
    <div className={cn("border-t border-nq-line px-3.5 py-2 text-[13px]", mark && "bg-[#FFF6D6]")}>
      <p className="mb-0.5 text-[11px] text-nq-ink3">{label}</p>
      {text && <p className="whitespace-pre-line">{text}</p>}
      {mark && <ChangeNote mark={mark} text={text} className="mt-0.5 text-xs" />}
    </div>
  );
}

type DayCardProps = { menu: MenuPublished; day: number; weekStart: string; today: boolean; className?: string };

export function DayCard({ menu, day, weekStart, today, className }: DayCardProps) {
  const date = dateOfDay(weekStart, day);
  const noCare = menu.noCare.includes(day);
  const row = menu.cells[String(day)] ?? {};
  const marks = menu.marks[String(day)] ?? {};
  const keys = [...menu.meals, ...Object.keys(marks).filter((k) => !menu.meals.includes(k))];
  const shown = keys.filter((k) => row[k] || marks[k]);
  return (
    <div className={cn("min-w-0 overflow-hidden rounded-xl border bg-white", today ? "border-[#4F6B44]" : "border-nq-line", className)}>
      <p className={cn("px-3.5 py-2 font-medium", today ? SAGE_DARK : SAGE)}>
        {DAY_NAMES[day - 1]}
        {today && " · today"}
        <span className="ml-1.5 text-xs font-normal">
          {dayNumber(date)} {monthShort(date)}
        </span>
      </p>
      {noCare && <p className="px-3.5 py-3 text-[13px] text-nq-ink3">No care this day</p>}
      {noCare && shown.length === 0 ? null : shown.length === 0 ? (
        <p className="px-3.5 py-3 text-[13px] text-nq-ink3">Nothing planned</p>
      ) : (
        shown.map((k) => (
          <Meal key={k} label={menu.labels[k] ?? k} text={row[k] ?? ""} mark={marks[k]} />
        ))
      )}
    </div>
  );
}

/** The whole week. `todayDay`: today's day number when the week is the current one. */
export function MenuRead({ menu, weekStart, todayDay }: { menu: MenuPublished; weekStart: string; todayDay: number | null }) {
  // Saturday and Sunday only when they have care (decided in riskcare: "a los padres solo les salen si tienen comidas"),
  // or when something was removed from them during the week.
  const days = [...new Set([...menu.days, ...Object.keys(menu.marks).map(Number)])]
    .sort()
    .filter((d) => d <= 5 || careDaysIn(menu).includes(d) || menu.marks[String(d)]);
  return (
    <>
      <WeekAnswers items={menu.weekView} />
      <div className="overflow-x-auto pb-1">
        {/* The columns of the style only count from md, where it is a grid. */}
        <div
          className="flex flex-col gap-2.5 md:grid md:min-w-[760px]"
          style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}
        >
          {days.map((d) => (
            <DayCard
              key={d}
              menu={menu}
              day={d}
              weekStart={weekStart}
              today={d === todayDay}
              className={d === todayDay ? "order-first md:order-none" : undefined}
            />
          ))}
        </div>
      </div>
    </>
  );
}
