"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarDays, ChevronLeft, ChevronRight, Pencil } from "lucide-react";
import { cn } from "@/lib/utils";
import { addDays, addMonthsTo, dayNumber, dayTitle, monthGrid, monthTitle } from "@/lib/calendar/days";
import { visibleKeys } from "@/lib/forms/answers";
import type { Answers, FieldDef } from "@/lib/forms/types";
import { FieldInput } from "@/components/forms/form-sheet";
import { RoutineIcon, tones } from "@/components/daily-routine/icons";
import { Input } from "@/components/ui/input";
import { monthMarks } from "@/lib/daily-routine/actions";
import { contentOf, entryText, isMeals, MEAL_KEY, nowIn, type Entry, type MealNames, type RoutineSection } from "@/lib/daily-routine/model";

// Pieces of Daily Routine shared by the board, the parents' timeline and the windows (docs/base-daily-routine.md,
// NQSphere 10/12/2026).

/** The round icon of a section, in its colours. */
export function SectionBadge({ section, size = "md" }: { section: Pick<RoutineSection, "icon" | "colour">; size?: "sm" | "md" }) {
  const t = tones(section.colour);
  return (
    <span
      className={cn("flex shrink-0 items-center justify-center rounded-full", size === "sm" ? "size-6" : "size-8")}
      style={{ background: t.bg, color: t.fg }}
    >
      <RoutineIcon name={section.icon} className={size === "sm" ? "size-3.5" : "size-4"} />
    </span>
  );
}

/** One answer of a section: pills with their icons for the choices, the engine's input for the rest. */
function RoutineField({ field, value, onChange, colour }: { field: FieldDef; value: unknown; onChange: (v: unknown) => void; colour: string }) {
  const t = tones(colour);
  if (field.type === "choice" || field.type === "choices" || field.type === "yes_no") {
    const options = field.type === "yes_no" ? [{ key: "yes", label: "Yes" }, { key: "no", label: "No" }] : field.options ?? [];
    const many = field.type === "choices";
    const picked = many ? (Array.isArray(value) ? (value as string[]) : []) : [];
    return (
      <div className="space-y-1.5 sm:col-span-2">
        <p className="text-[13px] text-nq-ink2">
          {field.label}
          {field.required && <span className="text-nq-bad"> *</span>}
        </p>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={field.label}>
          {options.map((o) => {
            const on = many ? picked.includes(o.key) : value === o.key;
            return (
              <button
                key={o.key}
                type="button"
                aria-pressed={on}
                onClick={() =>
                  onChange(many ? (on ? picked.filter((k) => k !== o.key) : [...picked, o.key]) : on && !field.required ? "" : o.key)
                }
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px]",
                  on ? "font-medium" : "border-nq-line bg-white text-nq-ink2 hover:bg-nq-page",
                )}
                style={on ? { background: t.bg, color: t.fg, borderColor: t.fg } : undefined}
              >
                <RoutineIcon name={"icon" in o ? o.icon : undefined} className="size-3.5" />
                {o.label}
              </button>
            );
          })}
        </div>
      </div>
    );
  }
  return <FieldInput field={field} value={value} onChange={onChange} onUpload={() => {}} uploadsOff links={{}} />;
}

/** The questions of a section (those whose "Show only if" is met). `skip`: a question answered elsewhere. */
export function SectionFields({
  section,
  answers,
  onChange,
  skip,
}: {
  section: RoutineSection;
  answers: Answers;
  onChange: (a: Answers) => void;
  skip?: string;
}) {
  const shown = visibleKeys(contentOf(section), answers, {});
  const fields = section.fields.filter((f) => f.key !== skip && shown.has(f.key));
  if (!fields.length) return null;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {fields.map((f) => (
        <RoutineField
          key={f.key}
          field={f}
          value={answers[f.key]}
          colour={section.colour}
          onChange={(v) => onChange({ ...answers, [f.key]: v as Answers[string] })}
        />
      ))}
    </div>
  );
}

/** The first answer of each required one-choice question, ticked (the sleep checks: Irene, 04/12/2026). */
export function firstAnswers(section: RoutineSection | null): Answers {
  if (!section) return {};
  return Object.fromEntries(
    section.fields
      .filter((f) => f.required && (f.type === "choice" || f.type === "yes_no"))
      .map((f) => [f.key, f.type === "yes_no" ? "yes" : (f.options?.[0]?.key ?? "")]),
  );
}

export const nameOf = (c: { firstName: string; lastName: string } | undefined) => (c ? `${c.firstName} ${c.lastName}`.trim() : "Child");

/** The time of an entry: the clock (today) until the person writes another one. */
export function useTime(clock: string, timeZone: string) {
  const [typed, setTyped] = useState<string | null>(null);
  return { at: typed ?? clock, setAt: setTyped, now: () => typed ?? (clock ? nowIn(timeZone) : "") };
}

export function TimeField({
  value,
  onChange,
  label = "Time",
  required = true,
}: {
  value: string;
  onChange: (v: string) => void;
  label?: string;
  required?: boolean;
}) {
  return (
    <label className="flex items-center gap-2 text-[13px] text-nq-ink2">
      {label}
      <Input type="time" value={value} onChange={(e) => onChange(e.target.value)} className="h-9 w-[120px]" required={required} />
    </label>
  );
}

/** One entry of a day, in the colours of its section: the board, "Their day" and the parents' timeline. */
export function EntryRow({
  entry,
  section,
  childName,
  meals,
  planned,
  onEdit,
}: {
  entry: Entry;
  section: RoutineSection | undefined;
  childName?: string;
  meals: MealNames;
  /** What was on the menu that day: meal -> text (Food offered: it is read from the Weekly Menu, never typed here). */
  planned?: Record<string, string>;
  onEdit?: () => void;
}) {
  const t = tones(section?.colour);
  const offered = section && isMeals(section) ? planned?.[String(entry.answers[MEAL_KEY] ?? "")] : undefined;
  return (
    <li className="flex items-start gap-3 rounded-[10px] border-l-[3px] px-3.5 py-2.5 text-sm" style={{ background: t.bg, borderColor: t.fg }}>
      {section && <SectionBadge section={section} size="sm" />}
      <span className="w-11 shrink-0 pt-0.5 font-medium tabular-nums">{entry.at}</span>
      <div className="min-w-0 flex-1">
        <p>
          {childName && <span className="font-medium">{childName} · </span>}
          <span style={{ color: t.fg }}>{section?.short ?? entry.section}</span>
        </p>
        <p className="text-nq-ink2">{entryText(section, entry, meals)}</p>
        {offered && <p className="text-xs text-nq-ink3">Food offered: {offered}</p>}
        {entry.edits.length > 0 && (
          <p className="mt-0.5 text-xs text-nq-ink3" title={onEdit ? entry.edits.map((e) => `Was: ${e.was} (${e.by})`).join("\n") : undefined}>
            Edited
          </p>
        )}
      </div>
      {onEdit && (
        <button type="button" onClick={onEdit} aria-label="Change the entry" className="rounded p-1 text-nq-ink3 hover:bg-white/70 hover:text-nq-ink">
          <Pencil className="size-3.5" strokeWidth={1.75} />
        </button>
      )}
    </li>
  );
}

/** The day with its arrows and a calendar (the days with something written have a dot). No day ahead of today. */
export function DayNav({
  day,
  today,
  link,
  who,
  written,
}: {
  day: string;
  today: string;
  /** The page and what it keeps in the address (a function can't come from the server). */
  link: { base: string; educator?: string; child?: string };
  /** Whose days the dots are: an educator's board or a child. */
  who: { educatorId?: string; childId?: string };
  /** The days written around `day`; the other months are asked for when they are opened. */
  written: string[];
}) {
  const hrefOf = (d: string) => {
    const q = new URLSearchParams();
    if (link.educator) q.set("educator", link.educator);
    if (link.child) q.set("child", link.child);
    if (d !== today) q.set("day", d);
    const s = q.toString();
    return s ? `${link.base}?${s}` : link.base;
  };
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(day);
  const [more, setMore] = useState<string[]>([]);
  const marks = new Set([...written, ...more]);
  const showMonth = (m: string) => {
    setMonth(m);
    // The dots are an extra: a calendar without them still works.
    void monthMarks(who, m)
      .then((days) => setMore((had) => [...had, ...days]))
      .catch(() => {});
  };
  const next = addDays(day, 1);
  const arrow = "flex size-8 items-center justify-center rounded-md border border-nq-line bg-white text-nq-ink2 hover:bg-nq-page";
  return (
    <div className="relative flex flex-wrap items-center gap-1.5">
      <Link href={hrefOf(addDays(day, -1))} aria-label="The day before" className={arrow}>
        <ChevronLeft className="size-4" strokeWidth={1.75} />
      </Link>
      <button
        type="button"
        onClick={() => {
          setMonth(day);
          setOpen(!open);
        }}
        className="flex h-8 items-center gap-2 whitespace-nowrap rounded-md border border-nq-line bg-white px-3 text-sm font-medium hover:bg-nq-page"
        aria-expanded={open}
      >
        <CalendarDays className="size-4 text-nq-ink3" strokeWidth={1.75} />
        {dayTitle(day)}
        {day === today && <span className="text-xs font-normal text-nq-acc">Today</span>}
      </button>
      {next <= today ? (
        <Link href={hrefOf(next)} aria-label="The day after" className={arrow}>
          <ChevronRight className="size-4" strokeWidth={1.75} />
        </Link>
      ) : (
        <span className={cn(arrow, "opacity-40")} aria-hidden>
          <ChevronRight className="size-4" strokeWidth={1.75} />
        </span>
      )}
      {day !== today && (
        <Link href={hrefOf(today)} className="ml-1 whitespace-nowrap text-[13px] text-nq-acc hover:underline">
          Back to today
        </Link>
      )}
      {open && (
        <div className="absolute left-0 top-10 z-20 w-[280px] rounded-[12px] border border-nq-line bg-white p-3 shadow-lg">
          <div className="mb-2 flex items-center justify-between">
            <button type="button" aria-label="Month before" onClick={() => showMonth(addMonthsTo(month, -1))} className="rounded p-1 hover:bg-nq-page">
              <ChevronLeft className="size-4" strokeWidth={1.75} />
            </button>
            <span className="text-sm font-medium">{monthTitle(month)}</span>
            <button type="button" aria-label="Month after" onClick={() => showMonth(addMonthsTo(month, 1))} className="rounded p-1 hover:bg-nq-page">
              <ChevronRight className="size-4" strokeWidth={1.75} />
            </button>
          </div>
          <div className="grid grid-cols-7 gap-0.5 text-center text-[11px] text-nq-ink3">
            {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
              <span key={i}>{d}</span>
            ))}
            {monthGrid(month).map((d) => {
              const other = d.slice(0, 7) !== month.slice(0, 7);
              const ahead = d > today;
              const cls = cn(
                "relative flex h-8 items-center justify-center rounded-md text-[13px]",
                d === day ? "bg-nq-ink text-white" : ahead ? "text-nq-ink3/50" : "text-nq-ink hover:bg-nq-page",
                other && d !== day && "opacity-50",
              );
              const dot = marks.has(d) && <span className="absolute bottom-1 size-1 rounded-full bg-nq-acc" />;
              return ahead ? (
                <span key={d} className={cls}>
                  {dayNumber(d)}
                </span>
              ) : (
                <Link key={d} href={hrefOf(d)} onClick={() => setOpen(false)} className={cls}>
                  {dayNumber(d)}
                  {dot}
                </Link>
              );
            })}
          </div>
          <p className="mt-2 text-[11px] text-nq-ink3">A dot: something was written that day.</p>
        </div>
      )}
    </div>
  );
}
