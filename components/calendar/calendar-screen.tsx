"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Check, ChevronLeft, ChevronRight, Plus, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDate, type DateFormat } from "@/lib/date-format";
import {
  addDays,
  addMonthsTo,
  dayNumber,
  dayTitle,
  monthGrid,
  monthTitle,
  weekdayOf,
  weekdayShort,
  weekOf,
  weekTitle,
} from "@/lib/calendar/days";
import type { CalendarEntry, CalendarKind } from "@/lib/calendar/types";
import type { ChatPerson } from "@/lib/chat/types";
import { MENU_ICONS } from "@/components/app-shell/icons";
import { Modal } from "@/components/app-shell/modal";
import { Button } from "@/components/ui/button";
import { AppointmentForm } from "@/components/calendar/appointment-form";
import { AppointmentWindow, timeText } from "@/components/calendar/appointment-window";
import { KINDS, KIND_KEYS, kindName } from "@/components/calendar/kinds";

// Calendar (docs/base-calendario.md; mockup docs/mockups/koolanga-educator-calendar.html). The same screen for every
// role. Month and week; on the right the chosen day, "Waiting for your answer" and "Show" (by kind, with how many in
// the month or week). The dates of the menus are all day and read only (part 1); the appointments have hours (part 2).

/** How many things a day of the month shows before "+N more". */
const IN_A_DAY = 2;
/** The hours of the week view. */
const FIRST_HOUR = 7;
const LAST_HOUR = 20;
const HOUR_PX = 44;

type View = "month" | "week";

/**
 * The alert of an invitation not answered yet (Irene, 07/12/2026: "una bola u otro color"): a solid dot, orange like the To do
 * and red when it starts today or tomorrow (the same rule as the To do row). The dashed outline stays; the dot is what
 * tells it apart at a glance, also in a day with several things.
 */
function PendingDot({ date, today, className }: { date: string; today: string; className?: string }) {
  const soon = date <= addDays(today, 1);
  return (
    <span
      aria-hidden
      className={cn(
        "inline-block size-2 shrink-0 rounded-full ring-2 ring-white",
        soon ? "bg-nq-badfill" : "bg-nq-warnfill",
        className,
      )}
    />
  );
}
const isWaiting = (e: CalendarEntry) => e.appointment?.myAnswer === "waiting";

export function CalendarScreen({
  entries,
  failed,
  today,
  start,
  dateFormat,
  timeZone,
  canCreate,
  people,
  serviceName,
}: {
  entries: CalendarEntry[];
  failed: string[];
  today: string;
  /** The day chosen when it opens (?date=, from Coming up), or today. */
  start: string;
  dateFormat: DateFormat;
  timeZone: string;
  /** She can make appointments (CALENDAR.VIEW.CREATE). */
  canCreate: boolean;
  /** Who she can invite (empty without canCreate). */
  people: ChatPerson[];
  serviceName: string;
}) {
  const [view, setView] = useState<View>("month");
  const [selected, setSelected] = useState(start);
  const [shown, setShown] = useState<Set<CalendarKind>>(() => new Set(KIND_KEYS));
  const [open, setOpen] = useState<CalendarEntry | null>(null);
  /** The form: a new appointment (edit = null) or the change of one. null = closed. */
  const [form, setForm] = useState<{ edit: CalendarEntry | null } | null>(null);

  const byDay = useMemo(() => {
    const map = new Map<string, CalendarEntry[]>();
    for (const e of entries) {
      if (!shown.has(e.kind)) continue;
      map.set(e.date, [...(map.get(e.date) ?? []), e]);
    }
    return map;
  }, [entries, shown]);

  const days = view === "month" ? monthGrid(selected) : weekOf(selected);
  const inView = (d: string) => (view === "month" ? d.slice(0, 7) === selected.slice(0, 7) : days.includes(d));
  const move = (n: number) => setSelected(view === "month" ? addMonthsTo(selected, n) : addDays(selected, 7 * n));
  const dayEntries = byDay.get(selected) ?? [];
  const waiting = entries.filter((e) => isWaiting(e) && e.date >= today);

  return (
    <>
      <h1 className="mb-3 text-2xl font-medium">Calendar</h1>
      {/* The bell and the photo of the frame are over the top right corner: the title is alone on that line. The toolbar
          has the same columns as the calendar below, so its button ends where the calendar ends. */}
      <div className="mb-4 grid gap-5 lg:grid-cols-[minmax(0,1fr)_290px]">
      <div className="flex flex-wrap items-center gap-3">
        <IconButton label={view === "month" ? "Previous month" : "Previous week"} onClick={() => move(-1)}>
          <ChevronLeft className="size-[17px]" strokeWidth={1.75} />
        </IconButton>
        <IconButton label={view === "month" ? "Next month" : "Next week"} onClick={() => move(1)}>
          <ChevronRight className="size-[17px]" strokeWidth={1.75} />
        </IconButton>
        <p className="min-w-[150px] text-lg font-medium">{view === "month" ? monthTitle(selected) : weekTitle(selected)}</p>
        <button
          type="button"
          onClick={() => setSelected(today)}
          className="rounded-lg border border-nq-line2 bg-white px-3.5 py-[7px] text-[13px] hover:bg-nq-hover"
        >
          Today
        </button>
        {waiting.length > 0 && (
          <button
            type="button"
            onClick={() => {
              const first = [...waiting].sort((a, b) => a.date.localeCompare(b.date))[0];
              setSelected(first.date);
              setOpen(first);
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-nq-warnfill bg-nq-warnbg px-3.5 py-[7px] text-[13px] text-nq-warn hover:opacity-90"
          >
            <PendingDot date={waiting.reduce((m, e) => (e.date < m ? e.date : m), waiting[0].date)} today={today} />
            {waiting.length} waiting for your answer
          </button>
        )}
        <div className="inline-flex overflow-hidden rounded-lg border border-nq-line2 bg-white text-[13px]" role="group">
          {(["month", "week"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className={cn("px-3.5 py-[7px]", view === v ? "bg-nq-ink text-white" : "text-nq-ink2 hover:bg-nq-hover")}
            >
              {v === "month" ? "Month" : "Week"}
            </button>
          ))}
        </div>
        {canCreate && (
          <Button type="button" className="ml-auto" onClick={() => setForm({ edit: null })}>
            <Plus /> New appointment
          </Button>
        )}
      </div>
      </div>

      {failed.length > 0 && (
        <p className="mb-3 text-xs text-nq-bad">Could not read the dates of {failed.join(", ")}. Try again later.</p>
      )}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_290px]">
        <div className="overflow-hidden rounded-[14px] border border-nq-line bg-white">
          {view === "month" ? (
            <MonthView
              days={days}
              today={today}
              selected={selected}
              inView={inView}
              byDay={byDay}
              onDay={setSelected}
              onEntry={setOpen}
            />
          ) : (
            <WeekView days={days} today={today} selected={selected} byDay={byDay} onDay={setSelected} onEntry={setOpen} timeZone={timeZone} />
          )}
        </div>

        <aside className="space-y-3 lg:sticky lg:top-5">
          <div className="rounded-[14px] border border-nq-line bg-white px-4 py-3.5">
            <p className="mb-2.5 text-[13px] text-nq-ink2">{dayTitle(selected)}</p>
            {dayEntries.length === 0 ? (
              <p className="text-[13px] text-nq-ink3">Nothing on this day.</p>
            ) : (
              dayEntries.map((e) => (
                <button
                  key={e.id}
                  type="button"
                  onClick={() => setOpen(e)}
                  className="flex w-full gap-2.5 border-t border-nq-line py-[9px] text-left first:border-t-0 first:pt-0"
                >
                  <span className={cn("w-1 shrink-0 rounded-sm", KINDS[e.kind].fill)} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs text-nq-ink3">
                      {e.appointment ? timeText(e.appointment.startTime, e.appointment.endTime) : "All day"} · {kindName(e.kind)}
                    </span>
                    <span className={cn("block font-medium", e.appointment?.myAnswer === "declined" && "line-through opacity-60")}>{e.title}</span>
                    {e.appointment?.myAnswer === "waiting" ? (
                      <span className="mt-[3px] flex items-center gap-1.5 text-xs text-nq-warn">
                        <PendingDot date={e.date} today={today} className="ring-0" />
                        Waiting for your answer
                      </span>
                    ) : (
                      !e.appointment && <Source entry={e} />
                    )}
                  </span>
                </button>
              ))
            )}
          </div>

          {waiting.length > 0 && (
            <div className="rounded-[14px] border border-nq-line bg-white px-4 py-3.5">
              <p className="mb-2.5 flex justify-between text-[13px] text-nq-ink2">
                <span>Waiting for your answer</span>
                <span className="text-nq-ink3">{waiting.length}</span>
              </p>
              {waiting.map((e) => (
                <button
                  key={e.id}
                  type="button"
                  onClick={() => {
                    setSelected(e.date);
                    setOpen(e);
                  }}
                  className="block w-full border-t border-nq-line py-[9px] text-left first:border-t-0 first:pt-0"
                >
                  <span className="flex items-center gap-1.5 font-medium">
                    <PendingDot date={e.date} today={today} className="ring-0" />
                    {e.title}
                  </span>
                  <span className="block text-xs text-nq-ink3">
                    {formatDate(e.date, dateFormat, timeZone)}
                    {e.appointment?.startTime ? `, ${e.appointment.startTime}` : ""} · from {e.appointment?.organiser}
                  </span>
                </button>
              ))}
            </div>
          )}

          <div className="rounded-[14px] border border-nq-line bg-white px-4 py-3.5">
            <p className="mb-2.5 flex justify-between text-[13px] text-nq-ink2">
              <span>Show</span>
              <span className="text-nq-ink3">this {view}</span>
            </p>
            {KIND_KEYS.map((k) => {
              const on = shown.has(k);
              const count = entries.filter((e) => e.kind === k && inView(e.date)).length;
              return (
                <button
                  key={k}
                  type="button"
                  aria-pressed={on}
                  onClick={() =>
                    setShown((s) => {
                      const next = new Set(s);
                      if (on) next.delete(k);
                      else next.add(k);
                      return next;
                    })
                  }
                  className="flex w-full items-center gap-2.5 py-[5px] text-left text-[13px]"
                >
                  <span
                    className={cn(
                      "flex size-4 shrink-0 items-center justify-center rounded border-2 text-white",
                      KINDS[k].border,
                      on && KINDS[k].fill,
                    )}
                  >
                    {on && <Check className="size-3" strokeWidth={3} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    {KINDS[k].label}
                    <small className="block text-[11px] text-nq-ink3">{KINDS[k].sub}</small>
                  </span>
                  <span className="text-xs text-nq-ink3">{count}</span>
                </button>
              );
            })}
            {waiting.length > 0 && (
              <p className="mt-2 flex items-center gap-2 border-t border-nq-line pt-2.5 text-xs text-nq-ink3">
                <PendingDot date={addDays(today, 30)} today={today} className="ring-0" />
                Dashed with a dot: you have not answered yet
              </p>
            )}
          </div>
        </aside>
      </div>

      <Modal open={open !== null} onClose={() => setOpen(null)} title={open?.title ?? ""}>
        {open &&
          (open.appointment ? (
            <AppointmentWindow
              entry={open}
              dateFormat={dateFormat}
              timeZone={timeZone}
              canCreate={canCreate}
              onEdit={() => {
                setForm({ edit: open });
                setOpen(null);
              }}
              onDone={() => setOpen(null)}
            />
          ) : (
            <EntryWindow entry={open} dateFormat={dateFormat} timeZone={timeZone} />
          ))}
      </Modal>

      <Modal open={form !== null} onClose={() => setForm(null)} title={form?.edit ? "Edit appointment" : "New appointment"}>
        {form && (
          <AppointmentForm
            edit={form.edit?.appointment ? { title: form.edit.title, date: form.edit.date, info: form.edit.appointment } : undefined}
            date={selected}
            people={people}
            serviceName={serviceName}
            onDone={() => setForm(null)}
            onCancel={() => setForm(null)}
          />
        )}
      </Modal>
    </>
  );
}

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="inline-flex size-[34px] items-center justify-center rounded-lg border border-nq-line2 bg-white hover:bg-nq-hover"
    >
      {children}
    </button>
  );
}

/** The menu a date comes from, with its icon. */
function Source({ entry }: { entry: CalendarEntry }) {
  const Icon = MENU_ICONS[entry.entryIcon];
  return (
    <span className="mt-[3px] inline-flex items-center gap-[3px] text-[11px] text-nq-ink3">
      <Icon className="size-[13px]" strokeWidth={1.75} />
      {entry.entryLabel}
    </span>
  );
}

/** A thing in a day of the month or in the "All day" row of the week. */
function Chip({ entry, today, onClick }: { entry: CalendarEntry; today: string; onClick: () => void }) {
  const Icon = MENU_ICONS[entry.entryIcon];
  const k = KINDS[entry.kind];
  return (
    <button
      type="button"
      title={entry.title}
      onClick={(ev) => {
        ev.stopPropagation();
        onClick();
      }}
      className={cn(
        "flex w-full min-w-0 shrink-0 items-start gap-[5px] rounded-md px-1.5 py-[3px] text-left text-[11.5px] leading-tight",
        k.bg,
        k.text,
        entry.appointment?.myAnswer === "declined" && "line-through opacity-60",
        isWaiting(entry) && "border border-dashed border-current",
      )}
    >
      {isWaiting(entry) && <PendingDot date={entry.date} today={today} className="mt-[3px] ring-0" />}
      {!entry.appointment && <Icon className="mt-px size-[13px] shrink-0" strokeWidth={1.75} />}
      <span className="line-clamp-2 min-w-0">
        {entry.appointment?.startTime && <b className="mr-1 font-medium">{entry.appointment.startTime}</b>}
        {entry.title}
      </span>
    </button>
  );
}

type GridProps = {
  days: string[];
  today: string;
  selected: string;
  byDay: Map<string, CalendarEntry[]>;
  onDay: (d: string) => void;
  onEntry: (e: CalendarEntry) => void;
};

function MonthView({ days, today, selected, inView, byDay, onDay, onEntry }: GridProps & { inView: (d: string) => boolean }) {
  return (
    <>
      <div className="grid grid-cols-7 border-b border-nq-line bg-[#FAFAF8]">
        {days.slice(0, 7).map((d) => (
          <div key={d} className="px-2.5 py-2 text-xs text-nq-ink3">
            {weekdayShort(d)}
          </div>
        ))}
      </div>
      <div className="grid auto-rows-[96px] grid-cols-7 sm:auto-rows-[122px]">
        {days.map((d, i) => {
          const list = byDay.get(d) ?? [];
          const extra = list.length - IN_A_DAY;
          return (
            <div
              key={d}
              role="button"
              tabIndex={0}
              aria-label={dayTitle(d)}
              aria-pressed={d === selected}
              onClick={() => onDay(d)}
              onKeyDown={(ev) => {
                if (ev.key === "Enter" || ev.key === " ") {
                  ev.preventDefault();
                  onDay(d);
                }
              }}
              className={cn(
                "flex min-w-0 cursor-pointer flex-col gap-[3px] overflow-hidden border-b border-r border-nq-line px-1.5 pb-[3px] pt-1 hover:bg-[#FBFBF9]",
                i % 7 === 6 && "border-r-0",
                weekdayOf(d) >= 5 && "bg-[#FCFCFA]",
                d === selected && "shadow-[inset_0_0_0_2px_#185FA5]",
              )}
            >
              <span className={cn("px-1 py-0.5 text-xs", inView(d) ? "text-nq-ink2" : "text-[#C2C0B8]")}>
                <b className={cn("font-normal", d === today && "rounded-[10px] bg-nq-acc px-[7px] py-px font-medium text-white")}>
                  {dayNumber(d)}
                </b>
                {list.some(isWaiting) && (
                  <PendingDot date={d} today={today} className="float-right mt-[3px]" />
                )}
              </span>
              {list.slice(0, IN_A_DAY).map((e) => (
                <Chip key={e.id} entry={e} today={today} onClick={() => onEntry(e)} />
              ))}
              {extra > 0 && <span className="px-1.5 text-xs text-nq-ink3">+{extra} more</span>}
            </div>
          );
        })}
      </div>
    </>
  );
}

/** Minutes since midnight now, in the service's time zone. Only in the browser (after the page shows), every minute. */
function useNowMinutes(timeZone: string) {
  const [minutes, setMinutes] = useState<number | null>(null);
  useEffect(() => {
    const read = () => {
      const parts = new Intl.DateTimeFormat("en-AU", { timeZone, hour: "numeric", minute: "numeric", hourCycle: "h23" })
        .formatToParts(new Date());
      const part = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
      setMinutes(part("hour") * 60 + part("minute"));
    };
    read();
    const timer = setInterval(read, 60_000);
    return () => clearInterval(timer);
  }, [timeZone]);
  return minutes;
}

const toMinutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

/** Inside the hours the week shows (an appointment before 7:00 or after 20:00 goes in the "All day" row, with its time). */
const inHours = (e: CalendarEntry) =>
  Boolean(e.appointment?.startTime && e.appointment.endTime) &&
  toMinutes(e.appointment!.startTime!) >= FIRST_HOUR * 60 &&
  toMinutes(e.appointment!.endTime!) <= LAST_HOUR * 60;

/** Side by side the ones that overlap: the column of each and how many columns its group has. */
function lanes(list: CalendarEntry[]) {
  const out: { entry: CalendarEntry; lane: number; of: number }[] = [];
  let group: typeof out = [];
  let groupEnd = -1;
  const ends: number[] = [];
  const close = () => {
    const of = Math.max(1, ...group.map((g) => g.lane + 1));
    for (const g of group) g.of = of;
    group = [];
    ends.length = 0;
  };
  for (const entry of list) {
    const a = toMinutes(entry.appointment!.startTime!);
    const b = toMinutes(entry.appointment!.endTime!);
    if (a >= groupEnd) {
      close();
      groupEnd = -1;
    }
    let lane = ends.findIndex((x) => x <= a);
    if (lane === -1) lane = ends.length;
    ends[lane] = b;
    groupEnd = Math.max(groupEnd, b);
    const item = { entry, lane, of: 1 };
    group.push(item);
    out.push(item);
  }
  close();
  return out;
}

function WeekView({ days, today, selected, byDay, onDay, onEntry, timeZone }: GridProps & { timeZone: string }) {
  const now = useNowMinutes(timeZone);
  const hours = Array.from({ length: LAST_HOUR - FIRST_HOUR }, (_, i) => FIRST_HOUR + i);
  const height = hours.length * HOUR_PX;
  const nowTop = now === null ? null : ((now - FIRST_HOUR * 60) / 60) * HOUR_PX;
  const cols = "grid grid-cols-[52px_repeat(7,minmax(0,1fr))]";
  return (
    <div className="overflow-x-auto">
      <div className="min-w-[640px]">
        <div className={cols}>
          <div className="border-b border-nq-line bg-[#FAFAF8]" />
          {days.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => onDay(d)}
              className={cn(
                "border-b border-nq-line bg-[#FAFAF8] p-2 text-center text-xs text-nq-ink2",
                d === selected && "shadow-[inset_0_-2px_0_#185FA5]",
              )}
            >
              {weekdayShort(d)}
              <b className={cn("block text-[17px] font-medium", d === today ? "text-nq-acc" : "text-nq-ink")}>{dayNumber(d)}</b>
            </button>
          ))}
          <div className="border-b border-nq-line2 py-1 pr-2 text-right text-[11px] text-nq-ink3">All day</div>
          {days.map((d) => (
            <div key={d} className="flex min-h-[30px] flex-col gap-[3px] border-b border-r border-nq-line2 border-r-nq-line p-1">
              {(byDay.get(d) ?? [])
                .filter((e) => !inHours(e))
                .map((e) => (
                  <Chip key={e.id} entry={e} today={today} onClick={() => onEntry(e)} />
                ))}
            </div>
          ))}
        </div>
        <div className={cols}>
          <div className="relative" style={{ height }}>
            {hours.map((h, i) =>
              i === 0 ? null : (
                <span key={h} className="absolute right-2 -translate-y-1.5 text-[11px] text-nq-ink3" style={{ top: i * HOUR_PX }}>
                  {h}:00
                </span>
              ),
            )}
          </div>
          {days.map((d) => (
            <div
              key={d}
              className="relative border-r border-nq-line last:border-r-0"
              style={{
                height,
                background: `repeating-linear-gradient(#fff 0, #fff ${HOUR_PX - 1}px, #E7E6E1 ${HOUR_PX - 1}px, #E7E6E1 ${HOUR_PX}px)`,
              }}
            >
              {lanes((byDay.get(d) ?? []).filter(inHours)).map(({ entry: e, lane, of }) => {
                const a = toMinutes(e.appointment!.startTime!);
                const b = toMinutes(e.appointment!.endTime!);
                const k = KINDS[e.kind];
                return (
                  <button
                    key={e.id}
                    type="button"
                    title={e.title}
                    onClick={() => onEntry(e)}
                    className={cn(
                      "absolute z-[1] overflow-hidden rounded-md border-l-[3px] px-1.5 py-0.5 text-left text-[11.5px] leading-tight",
                      k.bg,
                      k.text,
                      k.border,
                      e.appointment?.myAnswer === "declined" && "line-through opacity-60",
                      isWaiting(e) && "border-y border-r border-dashed",
                    )}
                    style={{
                      top: ((a - FIRST_HOUR * 60) / 60) * HOUR_PX + 1,
                      height: Math.max(((b - a) / 60) * HOUR_PX - 2, 18),
                      left: `calc(${(lane / of) * 100}% + 2px)`,
                      width: `calc(${100 / of}% - 4px)`,
                    }}
                  >
                    {isWaiting(e) && <PendingDot date={e.date} today={today} className="absolute right-1 top-1" />}
                    <b className="block font-medium">{e.title}</b>
                    <span className="block opacity-80">{timeText(e.appointment!.startTime, e.appointment!.endTime)}</span>
                  </button>
                );
              })}
              {d === today && nowTop !== null && nowTop >= 0 && nowTop <= height && (
                <div className="absolute inset-x-0 z-[2] border-t-2 border-nq-badfill" style={{ top: nowTop }} />
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** The window of a date that comes from a menu: where it comes from, that it changes by itself, and its button. */
function EntryWindow({ entry, dateFormat, timeZone }: { entry: CalendarEntry; dateFormat: DateFormat; timeZone: string }) {
  const k = KINDS[entry.kind];
  return (
    <div className="space-y-3">
      <p className="text-[13px] text-nq-ink3">
        <span className={cn("mr-1.5 inline-block size-2 rounded-full", k.fill)} />
        {k.label.replace(/s$/, "")} · calculated from {entry.entryLabel}, read only
      </p>
      <p>
        <span className="text-nq-ink2">Date: </span>
        {formatDate(entry.date, dateFormat, timeZone)} · all day
      </p>
      {entry.detail && <p className="text-nq-ink2">{entry.detail}</p>}
      <p className="flex gap-2 rounded-lg bg-nq-page px-3 py-2.5 text-[13px] text-nq-ink2">
        <RefreshCw className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.75} />
        <span>This date comes from {entry.entryLabel}. If the date changes there, it changes here by itself.</span>
      </p>
      <div className="flex justify-end pt-1">
        <Link href={entry.href} className="rounded-lg bg-nq-ink px-3.5 py-[7px] text-[13px] text-white hover:opacity-90">
          {entry.action}
        </Link>
      </div>
    </div>
  );
}
