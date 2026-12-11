"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarOff, ChevronLeft, ChevronRight, Copy, MoreHorizontal, Plus, Printer, Send, UtensilsCrossed, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { addDays, dayNumber, monthShort, weekTitle } from "@/lib/calendar/days";
import type { Answers, FormContent } from "@/lib/forms/types";
import { DAY_SECTION } from "@/lib/forms/kinds";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { FormError, Notice, selectClass } from "@/components/app-shell/form-parts";
import { Modal } from "@/components/app-shell/modal";
import { Pill } from "@/components/app-shell/page-parts";
import { useAction } from "@/components/app-shell/use-action";
import { FieldInput } from "@/components/forms/form-sheet";
import { DayCard, SAGE, SAGE_DARK } from "@/components/weekly-menu/menu-read";
import { printMenu } from "@/components/weekly-menu/print-menu";
import { publishMenu, saveMenu, weekToCopy } from "@/lib/weekly-menu/actions";
import {
  careDaysIn,
  cellOf,
  dateOfDay,
  DAY_NAMES,
  diffOf,
  MEAL_TEXT_MAX,
  planPublish,
  todayChanges,
  todayDayIn,
  type MealDef,
  type MenuDraft,
  type MenuPublished,
} from "@/lib/weekly-menu/model";

// The Weekly Menu of the educator (docs/base-weekly-menu.md, NQSphere 10/12/2026; mockup
// docs/mockups/nqsphere-care-weekly-menu.html #educator). ONE table: the meals she serves in rows, the days in
// columns, today in dark sage; she writes in each box. Save draft (only she sees it) and Publish (the parents read it).
// A box changed since it was published is yellow, with what the parents still read.

type Props = {
  weekStart: string;
  today: string;
  meals: MealDef[];
  /** The design with only "This week". */
  weekForm: FormContent;
  initial: MenuDraft;
  published: MenuPublished | null;
  /** When it was last published, as the person reads dates; null = never. */
  publishedOn: string | null;
  /** Her days of care (The Team): the days she can't remove, only mark as No care. */
  careDays: number[];
  others: { weekStart: string; meals: number; published: boolean }[];
  serviceId: string;
  serviceName: string;
  educatorName: string;
};

const clone = (d: MenuDraft): MenuDraft => JSON.parse(JSON.stringify(d));
const sameList = (a: number[], b: number[]) => [...a].sort().join() === [...b].sort().join();

export function MenuEditor(p: Props) {
  const [draft, setDraft] = useState<MenuDraft>(() => clone(p.initial));
  const [saved, setSaved] = useState(() => JSON.stringify(p.initial));
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmToday, setConfirmToday] = useState(false);
  const [copyDay, setCopyDay] = useState<number | null>(null);
  const [copyWeek, setCopyWeek] = useState(false);
  const { pending, error, setError, run } = useAction();

  const todayDay = todayDayIn(p.weekStart, p.today);
  const diff = diffOf(draft, p.published);
  const dirty = JSON.stringify(draft) !== saved;
  const careDays = careDaysIn(draft);
  const byKey = new Map(p.meals.map((m) => [m.key, m]));
  const rows = draft.meals.filter((k) => byKey.has(k));
  const weekFields = p.weekForm.sections.flatMap((s) => s.fields);
  // The meals as a design, to draw today as the parents will read it (window "Change today's menu?").
  const previewDesign: FormContent = {
    v: 1,
    sections: [{ key: DAY_SECTION, title: "", fields: p.meals.map((m) => ({ key: m.key, label: m.label, type: "short_text" as const })) }],
  };

  const change = (fn: (d: MenuDraft) => void) =>
    setDraft((d) => {
      const next = clone(d);
      fn(next);
      return next;
    });
  const setCell = (day: number, meal: string, text: string) =>
    change((d) => {
      const row = (d.cells[String(day)] ??= {});
      if (text) row[meal] = text;
      else delete row[meal];
    });

  function sameEveryDay(meal: string) {
    const first = careDays[0];
    if (first === undefined) return;
    const text = cellOf(draft, first, meal);
    change((d) => careDays.forEach((day) => ((d.cells[String(day)] ??= {})[meal] = text)));
    setNotice(`${byKey.get(meal)?.label}: ${DAY_NAMES[first - 1]} copied to every day. Save or publish to keep it.`);
  }

  function save() {
    run(
      () => saveMenu(p.weekStart, draft),
      (m) => {
        setSaved(JSON.stringify(draft));
        setNotice(m);
      },
    );
  }
  function publish(confirmed = false) {
    if (!confirmed && p.published && todayChanges(p.published, draft, todayDay).length > 0) {
      setError(null);
      setConfirmToday(true);
      return;
    }
    run(
      () => publishMenu(p.weekStart, draft),
      (m) => {
        setConfirmToday(false);
        setSaved(JSON.stringify(draft));
        setNotice(m);
      },
    );
  }

  const nav = (w: string) => `/care/weekly-menu?week=${w}`;
  const missingMeals = p.meals.filter((m) => !rows.includes(m.key));
  const weekend = [6, 7].filter((d) => !draft.days.includes(d));

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link href={nav(addDays(p.weekStart, -7))} aria-label="Previous week" className="rounded-lg border border-nq-line2 bg-white p-2 hover:bg-nq-hover">
            <ChevronLeft className="size-4" strokeWidth={1.75} />
          </Link>
          <span className="min-w-[190px] text-center text-[15px] font-medium">{weekTitle(p.weekStart)}</span>
          <Link href={nav(addDays(p.weekStart, 7))} aria-label="Next week" className="rounded-lg border border-nq-line2 bg-white p-2 hover:bg-nq-hover">
            <ChevronRight className="size-4" strokeWidth={1.75} />
          </Link>
          {todayDay === null && (
            <Button asChild variant="outline" size="sm" className="ml-1">
              <Link href="/care/weekly-menu">This week</Link>
            </Button>
          )}
          <span className="ml-2 flex items-center gap-1.5">
            {p.published ? <Pill tone="ok">Published {p.publishedOn}</Pill> : <Pill>Not published yet</Pill>}
            {diff.count > 0 && (
              <Pill tone="warn">
                {diff.count} change{diff.count === 1 ? "" : "s"} not published
              </Pill>
            )}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={!p.published}
            title={p.published ? "The published menu, to put up at home" : "Publish the menu first"}
            onClick={() =>
              p.published &&
              printMenu({
                menu: p.published,
                weekStart: p.weekStart,
                serviceName: p.serviceName,
                educatorName: p.educatorName,
                publishedOn: p.publishedOn ?? "",
              })
            }
          >
            <Printer strokeWidth={1.75} /> Print to display
          </Button>
          <Button type="button" variant="outline" disabled={pending || !dirty} onClick={save}>
            Save draft
          </Button>
          <Button type="button" disabled={pending || (Boolean(p.published) && diff.count === 0 && !dirty)} onClick={() => publish()}>
            <Send strokeWidth={1.75} /> {p.published ? "Publish changes" : "Publish menu"}
          </Button>
        </div>
      </div>
      <Notice message={notice} onClose={() => setNotice(null)} />
      {!confirmToday && (
        <div className="mb-3">
          <FormError message={error} />
        </div>
      )}

      {weekFields.length > 0 && (
        <div className="mb-3 rounded-[14px] border border-nq-line bg-white px-5 py-4">
          <p className="mb-3 font-medium">This week</p>
          <div className="grid gap-4 sm:grid-cols-2">
            {weekFields.map((f) => (
              <FieldInput
                key={f.key}
                field={f}
                value={draft.week[f.key]}
                onChange={(v) =>
                  change((d) => {
                    if (v === "" || (Array.isArray(v) && v.length === 0)) delete d.week[f.key];
                    else d.week[f.key] = v as Answers[string];
                  })
                }
                onUpload={() => undefined}
                uploadsOff
                links={{}}
              />
            ))}
          </div>
        </div>
      )}

      <div className="overflow-x-auto rounded-[14px] border border-nq-line bg-white">
        <table className="w-full min-w-[820px] table-fixed border-separate border-spacing-0 text-[13px]">
          <thead>
            <tr>
              <th className="w-[170px] border-b border-nq-line" />
              {draft.days.map((day) => {
                const off = draft.noCare.includes(day);
                const date = dateOfDay(p.weekStart, day);
                return (
                  <th
                    key={day}
                    className={cn(
                      "border-r border-white px-3 py-2 text-left font-medium last:border-r-0",
                      off ? "bg-nq-hover text-nq-ink3" : day === todayDay ? SAGE_DARK : SAGE,
                    )}
                  >
                    <div className="flex items-start justify-between gap-1">
                      <span>
                        {DAY_NAMES[day - 1]}
                        {day === todayDay && " · today"}
                        <span className="block text-xs font-normal opacity-80">
                          {dayNumber(date)} {monthShort(date)}
                          {off && " · no care"}
                        </span>
                      </span>
                      <DropdownMenu>
                        <DropdownMenuTrigger aria-label={`Options for ${DAY_NAMES[day - 1]}`} className="rounded p-0.5 opacity-75 hover:bg-white/40 hover:opacity-100">
                          <MoreHorizontal className="size-4" strokeWidth={1.75} />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="bg-white">
                          <DropdownMenuItem
                            onSelect={() =>
                              change((d) => {
                                d.noCare = off ? d.noCare.filter((x) => x !== day) : [...d.noCare, day];
                              })
                            }
                          >
                            {off ? <UtensilsCrossed strokeWidth={1.75} /> : <CalendarOff strokeWidth={1.75} />}
                            {off ? "We have care this day" : "No care this day"}
                          </DropdownMenuItem>
                          {!off && careDays.length > 1 && (
                            <DropdownMenuItem onSelect={() => setCopyDay(day)}>
                              <Copy strokeWidth={1.75} /> Copy this day to…
                            </DropdownMenuItem>
                          )}
                          {!p.careDays.includes(day) && draft.days.length > 1 && (
                            <DropdownMenuItem
                              onSelect={() =>
                                change((d) => {
                                  d.days = d.days.filter((x) => x !== day);
                                  d.noCare = d.noCare.filter((x) => x !== day);
                                  delete d.cells[String(day)];
                                })
                              }
                            >
                              <X strokeWidth={1.75} /> Remove {DAY_NAMES[day - 1]}
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((key) => {
              const meal = byKey.get(key)!;
              const empty = draft.days.every((d) => !cellOf(draft, d, key));
              return (
                <tr key={key}>
                  <td className="border-t border-nq-line px-3 py-2.5 align-top text-nq-ink2">
                    <div className="flex items-start justify-between gap-1">
                      <span className="font-medium text-nq-ink">{meal.label}</span>
                      {!meal.required && (
                        <button
                          type="button"
                          aria-label={`Remove ${meal.label}`}
                          title={empty ? `Remove ${meal.label}` : `Remove ${meal.label} (what is written goes too)`}
                          onClick={() =>
                            change((d) => {
                              d.meals = d.meals.filter((k) => k !== key);
                              for (const row of Object.values(d.cells)) delete row[key];
                            })
                          }
                          className="rounded p-0.5 text-nq-ink3 hover:bg-nq-hover hover:text-nq-ink2"
                        >
                          <X className="size-3.5" strokeWidth={1.75} />
                        </button>
                      )}
                    </div>
                    {careDays.length > 1 && (
                      <button type="button" onClick={() => sameEveryDay(key)} className="mt-1 flex items-center gap-1 text-xs text-nq-acc hover:underline">
                        <Copy className="size-3" strokeWidth={1.75} /> Same every day
                      </button>
                    )}
                    {meal.required && <p className="mt-1 text-[11px] text-nq-ink3">Your service asks for it every day</p>}
                  </td>
                  {draft.days.map((day) => {
                    if (draft.noCare.includes(day)) {
                      return <td key={day} className="border-l border-t border-nq-line bg-[repeating-linear-gradient(-45deg,#F6F6F3,#F6F6F3_6px,#EFEFEA_6px,#EFEFEA_12px)]" />;
                    }
                    const text = cellOf(draft, day, key);
                    const changed = diff.cells.has(`${day}:${key}`);
                    const before = p.published ? cellOf(p.published, day, key) : "";
                    return (
                      <td key={day} className={cn("border-l border-t border-nq-line align-top", changed ? "bg-[#FFF6D6]" : day === todayDay && "bg-[#FBFCFA]")}>
                        <textarea
                          aria-label={`${DAY_NAMES[day - 1]}, ${meal.label}`}
                          value={text}
                          maxLength={MEAL_TEXT_MAX}
                          rows={meal.long ? 4 : 3}
                          placeholder={meal.required ? "Needed to publish" : meal.help || "Nothing planned"}
                          onChange={(e) => setCell(day, key, e.target.value)}
                          className={cn(
                            "block w-full resize-none bg-transparent px-3 py-2 leading-snug outline-none placeholder:text-nq-ink3 focus:bg-white focus:shadow-[inset_0_0_0_2px_#185FA5]",
                            meal.required && "placeholder:text-nq-bad",
                          )}
                        />
                        {changed && (
                          <p className="px-3 pb-2 text-[11px] text-nq-warn">Not published · {before ? `was "${before}"` : "new"}</p>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={draft.days.length + 1} className="border-t border-nq-line px-3 py-4 text-nq-ink3">
                  Add the meals you serve.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-[13px] text-nq-ink2">
        {missingMeals.length > 0 && <span>Add a meal you serve:</span>}
        {missingMeals.map((m) => (
          <button
            key={m.key}
            type="button"
            onClick={() => change((d) => (d.meals = p.meals.map((x) => x.key).filter((k) => k === m.key || d.meals.includes(k))))}
            className="inline-flex items-center gap-1 rounded-lg border border-dashed border-nq-line2 bg-white px-3 py-1.5 hover:border-solid"
          >
            <Plus className="size-3.5" strokeWidth={1.75} /> {m.label}
          </button>
        ))}
        <span className="ml-auto flex flex-wrap gap-2">
          {weekend.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => change((x) => (x.days = [...x.days, d].sort()))}
              className="inline-flex items-center gap-1 rounded-lg border border-dashed border-nq-line2 bg-white px-3 py-1.5 hover:border-solid"
            >
              <Plus className="size-3.5" strokeWidth={1.75} /> Add {DAY_NAMES[d - 1]}
            </button>
          ))}
          {p.others.length > 0 && (
            <Button type="button" variant="outline" size="sm" onClick={() => setCopyWeek(true)}>
              <Copy strokeWidth={1.75} /> Copy another week
            </Button>
          )}
        </span>
      </div>
      <p className="mt-4 text-xs text-nq-ink3">
        The days are your Days of care (The Team, Professional details)
        {sameList(p.careDays, [1, 2, 3, 4, 5]) ? ": Monday to Friday" : ""}. For a public holiday, use No care this day (the
        ⋯ of the day): parents see &quot;No care&quot; and you are not reminded.
      </p>

      <Modal open={confirmToday} onClose={() => setConfirmToday(false)} title="Change today's menu?">
        <div className="space-y-3">
          <p className="text-sm text-nq-ink2">
            You changed {todayDay ? DAY_NAMES[todayDay - 1] : "today"}, and parents already saw it. They will see the change
            marked, with what was planned.
          </p>
          {todayDay && p.published && (
            <DayCard
              menu={planPublish(p.published, draft, previewDesign, todayDay, new Date().toISOString())}
              day={todayDay}
              weekStart={p.weekStart}
              today
            />
          )}
          <p className="text-xs text-nq-ink3">Changes to other days and other weeks arrive without a mark.</p>
          <FormError message={error} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setConfirmToday(false)}>
              Cancel
            </Button>
            <Button type="button" disabled={pending} onClick={() => publish(true)}>
              {pending ? "Publishing..." : "Publish"}
            </Button>
          </div>
        </div>
      </Modal>

      <CopyDayWindow
        day={copyDay}
        careDays={careDays}
        onClose={() => setCopyDay(null)}
        onCopy={(targets) => {
          const from = copyDay!;
          change((d) => {
            for (const t of targets) for (const k of d.meals) (d.cells[String(t)] ??= {})[k] = cellOf(d, from, k);
            for (const t of targets) for (const k of d.meals) if (!d.cells[String(t)][k]) delete d.cells[String(t)][k];
          });
          setCopyDay(null);
          setNotice("Copied. Save or publish to keep it.");
        }}
      />

      <CopyWeekWindow
        open={copyWeek}
        others={p.others}
        onClose={() => setCopyWeek(false)}
        onCopy={(from, all) => {
          change((d) => {
            const known = new Set(p.meals.map((m) => m.key));
            const meals = new Set([...d.meals, ...from.meals.filter((k) => known.has(k))]);
            d.meals = p.meals.map((m) => m.key).filter((k) => meals.has(k));
            for (const day of careDaysIn(d)) {
              for (const k of d.meals) {
                const t = cellOf(from, day, k);
                if (t && (all || !cellOf(d, day, k))) (d.cells[String(day)] ??= {})[k] = t;
                else if (all && !t) delete d.cells[String(day)]?.[k];
              }
            }
          });
          setCopyWeek(false);
          setNotice("Copied. Change what you need, then save or publish.");
        }}
      />
    </>
  );
}

function CopyDayWindow({
  day,
  careDays,
  onClose,
  onCopy,
}: {
  day: number | null;
  careDays: number[];
  onClose: () => void;
  onCopy: (targets: number[]) => void;
}) {
  const [picked, setPicked] = useState<number[]>([]);
  const others = careDays.filter((d) => d !== day);
  return (
    <Modal open={day !== null} onClose={onClose} title={day ? `Copy ${DAY_NAMES[day - 1]} to…` : "Copy"}>
      <div className="space-y-3">
        <p className="text-sm text-nq-ink2">
          Every meal of {day ? DAY_NAMES[day - 1] : "the day"} replaces the same meal on the days you tick.
        </p>
        <div className="space-y-1.5">
          {others.map((d) => (
            <label key={d} className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={picked.includes(d)}
                onChange={(e) => setPicked(e.target.checked ? [...picked, d] : picked.filter((x) => x !== d))}
                className="size-4 accent-nq-acc"
              />
              {DAY_NAMES[d - 1]}
            </label>
          ))}
        </div>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={picked.length === 0}
            onClick={() => {
              onCopy(picked);
              setPicked([]);
            }}
          >
            Copy
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function CopyWeekWindow({
  open,
  others,
  onClose,
  onCopy,
}: {
  open: boolean;
  others: { weekStart: string; meals: number; published: boolean }[];
  onClose: () => void;
  onCopy: (from: MenuDraft, all: boolean) => void;
}) {
  const [week, setWeek] = useState(others[0]?.weekStart ?? "");
  const [all, setAll] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  return (
    <Modal open={open} onClose={onClose} title="Copy another week">
      <div className="space-y-3">
        <p className="text-sm text-nq-ink2">Nothing is saved until you press Save draft or Publish.</p>
        <label className="block space-y-1.5 text-[13px] text-nq-ink2">
          Copy from
          <select value={week} onChange={(e) => setWeek(e.target.value)} className={selectClass}>
            {others.map((o) => (
              <option key={o.weekStart} value={o.weekStart}>
                {weekTitle(o.weekStart)} · {o.published ? "Published" : "Draft"} · {o.meals} meals
              </option>
            ))}
          </select>
        </label>
        <div className="space-y-1.5 text-sm">
          <label className="flex cursor-pointer items-center gap-2">
            <input type="radio" checked={!all} onChange={() => setAll(false)} className="accent-nq-acc" />
            Only the empty boxes (what you wrote this week stays)
          </label>
          <label className="flex cursor-pointer items-center gap-2">
            <input type="radio" checked={all} onChange={() => setAll(true)} className="accent-nq-acc" />
            Replace the whole week
          </label>
        </div>
        <FormError message={error} />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={!week || pending}
            onClick={async () => {
              setPending(true);
              setError(null);
              const r = await weekToCopy(week);
              setPending(false);
              if ("error" in r) setError(r.error);
              else onCopy(r.draft, all);
            }}
          >
            {pending ? "Copying..." : "Copy"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
