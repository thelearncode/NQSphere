"use client";

import { useState } from "react";
import { CalendarOff, Copy, Eye, MoreHorizontal, Plus, Printer, Send, Undo2, UtensilsCrossed, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { dayNumber, monthShort, weekTitle } from "@/lib/calendar/days";
import type { Answers, FormContent } from "@/lib/forms/types";
import { DAY_SECTION } from "@/lib/forms/kinds";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { FormError, Notice, selectClass, textareaClass } from "@/components/app-shell/form-parts";
import { Modal } from "@/components/app-shell/modal";
import { Pill } from "@/components/app-shell/page-parts";
import { useAction } from "@/components/app-shell/use-action";
import { FieldInput } from "@/components/forms/form-sheet";
import { ChangeNote, DayCard, MenuRead, SAGE, SAGE_DARK } from "@/components/weekly-menu/menu-read";
import { printMenu } from "@/components/weekly-menu/print-menu";
import { publishMenu, saveMenu, weekToCopy } from "@/lib/weekly-menu/actions";
import {
  careDaysIn,
  cellOf,
  dateOfDay,
  DAY_NAMES,
  daysToMark,
  diffOf,
  MEAL_TEXT_MAX,
  planPublish,
  weekStarted,
  todayDayIn,
  type MealDef,
  type MenuDraft,
  type MenuPublished,
} from "@/lib/weekly-menu/model";
import { WeekNav } from "@/components/weekly-menu/week-nav";
import { DietaryGuidelinesLink } from "@/components/weekly-menu/dietary-guidelines";

// The Weekly Menu of the educator (docs/base-weekly-menu.md, NQSphere 10/12/2026; mockup
// docs/mockups/nqsphere-care-weekly-menu.html #educator). ONE table: the meals she serves in rows, the days in
// columns, today in dark sage; she writes in each box. Save draft (only she sees it) and Publish (the parents read it).
// A box changed since it was published is yellow, with what the parents still read and "Put back" to write it again
// (Irene, 13/12/2026). A change made during the week keeps its mark in her table too, the same line the parents see, and
// "What parents see" shows the published menu as they read it (Irene, 13/12/2026: "ella también lo debe ver").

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
  const [asParents, setAsParents] = useState(false);
  const [copyDay, setCopyDay] = useState<number | null>(null);
  const [sameMeal, setSameMeal] = useState<string | null>(null);
  const [copyWeek, setCopyWeek] = useState(false);
  const { pending, error, setError, run } = useAction();

  const todayDay = todayDayIn(p.weekStart, p.today);
  const started = weekStarted(p.weekStart, p.today);
  const marked = daysToMark(p.published, draft, started);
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

  // "Same every day": she writes what goes on every day with care (Irene, 13/12/2026). Before, it copied Monday without
  // asking, and an empty Monday wiped the other days.
  function writeEveryDay(meal: string, text: string) {
    change((d) => careDays.forEach((day) => ((d.cells[String(day)] ??= {})[meal] = text)));
    setSameMeal(null);
    setNotice(`${byKey.get(meal)?.label} written on every day. Save or publish to keep it.`);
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
    if (!confirmed && marked.length > 0) {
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

  const missingMeals = p.meals.filter((m) => !rows.includes(m.key));
  const weekend = [6, 7].filter((d) => !draft.days.includes(d));

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <WeekNav weekStart={p.weekStart} current={todayDay !== null} />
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
          <DietaryGuidelinesLink />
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
          <Button
            type="button"
            variant="outline"
            disabled={!p.published}
            title={p.published ? "The published menu, as parents read it" : "Publish the menu first"}
            onClick={() => setAsParents(true)}
          >
            <Eye strokeWidth={1.75} /> What parents see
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
                      <button type="button" onClick={() => setSameMeal(key)} className="mt-1 flex items-center gap-1 text-xs text-nq-acc hover:underline">
                        <Copy className="size-3" strokeWidth={1.75} /> Same every day
                      </button>
                    )}
                    {meal.required && <p className="mt-1 text-[11px] text-nq-ink3">Your service asks for it every day</p>}
                  </td>
                  {draft.days.map((day) => {
                    const text = cellOf(draft, day, key);
                    const changed = diff.cells.has(`${day}:${key}`);
                    const before = p.published ? cellOf(p.published, day, key) : "";
                    // The change already published this week, as the parents see it marked.
                    const mark = p.published?.marks[String(day)]?.[key];
                    const markNote = mark && (
                      <div className="px-3 pb-2 text-[11px]">
                        <ChangeNote mark={mark} text={before} />
                      </div>
                    );
                    if (draft.noCare.includes(day)) {
                      return (
                        <td key={day} className="border-l border-t border-nq-line bg-[repeating-linear-gradient(-45deg,#F6F6F3,#F6F6F3_6px,#EFEFEA_6px,#EFEFEA_12px)] pt-2 align-top">
                          {markNote}
                        </td>
                      );
                    }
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
                        {markNote}
                        {changed && (
                          <div className="break-words px-3 pb-2 text-[11px] text-nq-warn">
                            {before ? `Parents still see: ${before}` : "Parents don't see it yet"}
                            {before && (
                              <button
                                type="button"
                                aria-label={`Put back ${DAY_NAMES[day - 1]}, ${meal.label}`}
                                onClick={() => setCell(day, key, before)}
                                className="mt-0.5 flex items-center gap-1 font-medium text-nq-acc hover:underline"
                              >
                                <Undo2 className="size-3" strokeWidth={1.75} /> Put back
                              </button>
                            )}
                          </div>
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
        ⋯ of the day): parents see &quot;No care&quot; and you are not reminded. Daily Routine shows today&apos;s meals from what
        you publish.
      </p>

      <Modal open={confirmToday} onClose={() => setConfirmToday(false)} title="Change this week's menu?" wide={marked.length > 2}>
        <div className="space-y-3">
          <p className="text-sm text-nq-ink2">
            This week has already started and parents saw the menu. They will see each change marked, with what it was before.
          </p>
          {p.published && marked.length > 0 && (
            <div className={cn("grid gap-2.5", marked.length > 1 && "sm:grid-cols-2", marked.length > 2 && "lg:grid-cols-3")}>
              {marked.map((day) => (
                <DayCard
                  key={day}
                  menu={planPublish(p.published, draft, previewDesign, true, new Date().toISOString())}
                  day={day}
                  weekStart={p.weekStart}
                  today={day === todayDay}
                />
              ))}
            </div>
          )}
          <p className="text-xs text-nq-ink3">Changes made before a week starts arrive without a mark.</p>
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

      <Modal open={asParents} onClose={() => setAsParents(false)} title="What parents see" wide>
        {p.published && (
          <div className="max-h-[70vh] overflow-y-auto">
            {diff.count > 0 && <p className="mb-3 text-sm text-nq-ink2">Your changes not published yet are not here.</p>}
            <MenuRead menu={p.published} weekStart={p.weekStart} todayDay={todayDay} />
          </div>
        )}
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

      <Modal open={sameMeal !== null} onClose={() => setSameMeal(null)} title={`${byKey.get(sameMeal ?? "")?.label ?? "Meal"}, every day`}>
        {sameMeal !== null && (
          <SameDayForm
            label={byKey.get(sameMeal)?.label ?? "Meal"}
            written={careDays.map((day) => ({ day, text: cellOf(draft, day, sameMeal).trim() }))}
            onClose={() => setSameMeal(null)}
            onWrite={(text) => writeEveryDay(sameMeal, text)}
          />
        )}
      </Modal>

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

/** The text for every day of one meal: it starts with the first day that has something, and says what it replaces. */
function SameDayForm({
  label,
  written,
  onClose,
  onWrite,
}: {
  label: string;
  written: { day: number; text: string }[];
  onClose: () => void;
  onWrite: (text: string) => void;
}) {
  const [text, setText] = useState(() => written.find((w) => w.text)?.text ?? "");
  const clean = text.trim();
  const replaced = written.filter((w) => w.text && w.text !== clean).map((w) => DAY_NAMES[w.day - 1]);
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (clean) onWrite(clean);
      }}
    >
      <textarea
        aria-label={`${label} for every day`}
        value={text}
        maxLength={MEAL_TEXT_MAX}
        rows={3}
        autoFocus
        onChange={(e) => setText(e.target.value)}
        className={textareaClass}
      />
      {clean && replaced.length > 0 && (
        <p className="text-sm text-nq-warn">This replaces what is written on {replaced.join(", ")}.</p>
      )}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={!clean}>
          Write in every day
        </Button>
      </div>
    </form>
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
