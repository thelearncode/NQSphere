"use client";

import { useState } from "react";
import { MessageSquarePlus } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Answers } from "@/lib/forms/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormError, selectClass } from "@/components/app-shell/form-parts";
import { Modal } from "@/components/app-shell/modal";
import { useAction } from "@/components/app-shell/use-action";
import { tones } from "@/components/daily-routine/icons";
import { nameOf, SectionBadge, SectionFields, TimeField, useTime } from "@/components/daily-routine/parts";
import { MenuWindow } from "@/components/daily-routine/windows";
import { addEntries, saveDetails } from "@/lib/daily-routine/actions";
import type { Board, BoardChild, Need } from "@/lib/daily-routine/read";
import {
  isMeals,
  perChildField,
  perChildText,
  proposedMeal,
  type MealNames,
  type RoutineSection,
} from "@/lib/daily-routine/model";

// The panel of the open section of the board (docs/base-daily-routine.md, NQSphere 10/12/2026, option 2): tick the
// children (one tap, one entry each), one row per child (Meals), start of a sleep, or once a day per child.

/** What a child needs (Medical Conditions), next to their name. */
export function NeedTags({ needs }: { needs: Need[] | undefined }) {
  if (!needs?.length) return null;
  return (
    <span className="flex flex-wrap gap-1">
      {needs.map((n) => (
        <span key={n.title} title={n.detail || undefined} className="rounded-full bg-nq-warnbg px-2 py-0.5 text-[11px] font-medium text-nq-warn">
          {n.title}
        </span>
      ))}
    </span>
  );
}

const forChildren = (n: number) => (n ? ` for ${n} ${n === 1 ? "child" : "children"}` : "");

type Common = {
  board: Board;
  section: RoutineSection;
  here: BoardChild[];
  /** The time now on today's board; "" on a past day (the time is typed). */
  clock: string;
  timeZone: string;
  onDone: (m: string) => void;
};

function ChildChips({ kids, picked, onChange }: { kids: BoardChild[]; picked: string[]; onChange: (ids: string[]) => void }) {
  const all = kids.length > 0 && kids.every((k) => picked.includes(k.id));
  return (
    <div className="flex flex-wrap gap-1.5">
      <button
        type="button"
        onClick={() => onChange(all ? [] : kids.map((k) => k.id))}
        className={cn("rounded-full border px-3 py-1.5 text-[13px]", all ? "border-nq-ink bg-nq-ink text-white" : "border-nq-line bg-white hover:bg-nq-page")}
      >
        All
      </button>
      {kids.map((k) => {
        const on = picked.includes(k.id);
        return (
          <button
            key={k.id}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? picked.filter((x) => x !== k.id) : [...picked, k.id])}
            className={cn(
              "rounded-full border px-3 py-1.5 text-[13px]",
              on ? "border-nq-acc bg-nq-accbg font-medium text-nq-acc" : "border-nq-line bg-white hover:bg-nq-page",
            )}
          >
            {nameOf(k)}
          </button>
        );
      })}
    </div>
  );
}

export function TickPanel({ board, section, here, clock, timeZone, onDone }: Common) {
  const [picked, setPicked] = useState<string[]>([]);
  const time = useTime(clock, timeZone);
  const [end, setEnd] = useState("");
  const [answers, setAnswers] = useState<Answers>({});
  const { pending, error, run } = useAction();
  const sleeping = section.how === "sleep";
  // A sleep of a past day is written whole: fell asleep and woke up.
  const whole = sleeping && !clock;
  if (here.length === 0) return <p className="text-[13px] text-nq-ink3">{sleeping ? "Everybody here is asleep." : "Mark who's here first."}</p>;
  return (
    <div className="space-y-4">
      <ChildChips kids={here} picked={picked} onChange={setPicked} />
      <SectionFields section={section} answers={answers} onChange={setAnswers} />
      <FormError message={error} />
      <div className="flex flex-wrap items-center gap-3">
        <TimeField value={time.at} onChange={time.setAt} label={sleeping ? "Fell asleep at" : "Time"} />
        {whole && <TimeField value={end} onChange={setEnd} label="Woke up at" />}
        <Button
          type="button"
          disabled={pending || picked.length === 0 || (whole && !end)}
          onClick={() =>
            run(
              () =>
                addEntries({
                  educatorId: board.educatorId,
                  day: board.day,
                  section: section.key,
                  at: time.now(),
                  end: whole ? end : undefined,
                  children: picked.map((childId) => ({ childId })),
                  answers,
                }),
              onDone,
            )
          }
        >
          {pending ? "Saving..." : `${sleeping && !whole ? "Fell asleep" : "Add"}${forChildren(picked.length)}`}
        </Button>
      </div>
    </div>
  );
}

export function PerChildPanel({
  board,
  section,
  here,
  clock,
  timeZone,
  onDone,
  meals,
  planned,
  savedMeals,
  needs,
  menuStart,
  onNotice,
}: Common & {
  /** The menu was published on its own: say so without emptying the panel. */
  onNotice: (m: string) => void;
  meals: { keys: string[]; names: MealNames };
  planned: Record<string, string>;
  savedMeals: Set<string>;
  needs: Record<string, Need[]>;
  /** What "Change menu" starts with; null = the person can't change that menu here. */
  menuStart: Record<string, string> | null;
}) {
  const field = perChildField(section);
  const ownText = perChildText(section);
  const withMeal = isMeals(section) && meals.keys.length > 0;
  const isToday = Boolean(clock);
  const [meal, setMeal] = useState(() => (withMeal ? (proposedMeal(meals.keys, planned, savedMeals) ?? "") : ""));
  const time = useTime(clock, timeZone);
  const [each, setEach] = useState<Record<string, string>>({});
  const [comments, setComments] = useState<Record<string, string>>({});
  const [answers, setAnswers] = useState<Answers>({});
  // The menu window: "save" = it was opened by Save, which goes on once the menu is published (Irene, 30/11/2026).
  const [menu, setMenu] = useState<"change" | "save" | null>(null);
  const { pending, error, run } = useAction();
  if (here.length === 0) return <p className="text-[13px] text-nq-ink3">Mark who&apos;s here first.</p>;
  if (!field) return <p className="text-[13px] text-nq-ink3">This section has no one-choice question: fix its design in Master Data &gt; Forms.</p>;
  const t = tones(section.colour);
  const count = Object.values(each).filter(Boolean).length;
  // Today, a meal that is not on the menu can't be written (Irene, 28/11/2026). The server checks it too.
  const blocked = withMeal && isToday && !planned[meal];
  const save = () =>
    run(
      () =>
        addEntries({
          educatorId: board.educatorId,
          day: board.day,
          section: section.key,
          at: time.now(),
          children: here.map((k) => ({ childId: k.id, answer: each[k.id], comment: comments[k.id] })),
          answers,
          meal: withMeal ? meal : undefined,
        }),
      onDone,
    );
  return (
    <div className="space-y-4">
      {withMeal && (
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-[13px] text-nq-ink2">
            Meal
            <select value={meal} onChange={(e) => setMeal(e.target.value)} className={cn(selectClass, "w-48")}>
              {meals.keys.map((k) => (
                <option key={k} value={k}>
                  {meals.names[k]}
                  {savedMeals.has(k) ? " (saved)" : ""}
                </option>
              ))}
            </select>
          </label>
          <span className="text-[13px] text-nq-ink2">
            {planned[meal] ? (
              <>
                On the menu: <span className="text-nq-ink">{planned[meal]}</span>
              </>
            ) : (
              <span className="text-nq-ink3">
                {Object.keys(planned).length === 0
                  ? `There is no Weekly Menu for ${isToday ? "today yet" : "that day"}.`
                  : "Nothing on the menu for this meal."}
              </span>
            )}
          </span>
          {menuStart && (
            <button type="button" onClick={() => setMenu("change")} className="text-[13px] text-nq-acc hover:underline">
              {planned[meal] ? "Change menu" : "Fill in today's menu"}
            </button>
          )}
        </div>
      )}
      <div className="rounded-[10px] border border-nq-line">
        <div className="flex flex-wrap items-center gap-2 border-b border-nq-line px-3 py-2 text-[13px] text-nq-ink2">
          <span className="flex-1">{field.label}, for each child</span>
          <span className="text-xs text-nq-ink3">All:</span>
          {(field.options ?? []).map((o) => (
            <button
              key={o.key}
              type="button"
              onClick={() => setEach(Object.fromEntries(here.map((k) => [k.id, o.key])))}
              className="rounded-full border border-nq-line bg-white px-2 py-0.5 text-xs hover:bg-nq-page"
            >
              {o.label}
            </button>
          ))}
        </div>
        <ul className="divide-y divide-nq-line">
          {here.map((k) => (
            <li key={k.id} className="flex flex-wrap items-center gap-2 px-3 py-2">
              <span className="flex w-40 flex-col gap-0.5 text-sm font-medium">
                {nameOf(k)}
                <NeedTags needs={needs[k.id]} />
              </span>
              {(field.options ?? []).map((o) => {
                const on = each[k.id] === o.key;
                return (
                  <button
                    key={o.key}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setEach({ ...each, [k.id]: on ? "" : o.key })}
                    className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[13px]", !on && "border-nq-line bg-white text-nq-ink2 hover:bg-nq-page")}
                    style={on ? { background: t.bg, color: t.fg, borderColor: t.fg } : undefined}
                  >
                    {o.icon && <SectionBadge section={{ icon: o.icon, colour: section.colour }} size="sm" />}
                    {o.label}
                  </button>
                );
              })}
              {ownText &&
                (comments[k.id] === undefined ? (
                  <button
                    type="button"
                    onClick={() => setComments({ ...comments, [k.id]: "" })}
                    aria-label={`${ownText.label} for ${nameOf(k)}`}
                    title={`${ownText.label} for ${k.firstName}`}
                    className="rounded p-1 text-nq-ink3 hover:bg-nq-page hover:text-nq-ink"
                  >
                    <MessageSquarePlus className="size-4" strokeWidth={1.75} />
                  </button>
                ) : (
                  <Input
                    autoFocus
                    value={comments[k.id]}
                    onChange={(e) => setComments({ ...comments, [k.id]: e.target.value })}
                    placeholder={`${ownText.label} for ${k.firstName}`}
                    className="h-8 min-w-[180px] flex-1"
                  />
                ))}
            </li>
          ))}
        </ul>
      </div>
      <SectionFields section={section} answers={answers} onChange={setAnswers} skip={field.key} />
      <FormError message={error} />
      {blocked && !menuStart && (
        <p className="text-[13px] text-nq-warn">This meal is not on today&apos;s menu yet: the educator fills it in before it can be written.</p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <TimeField value={time.at} onChange={time.setAt} />
        <Button type="button" disabled={pending || count === 0 || (blocked && !menuStart)} onClick={() => (blocked ? setMenu("save") : save())}>
          {pending ? "Saving..." : `Save${forChildren(count)}`}
        </Button>
        <span className="text-xs text-nq-ink3">A child left without an answer gets no entry.</span>
      </div>
      {menuStart && (
        <Modal open={menu !== null} onClose={() => setMenu(null)} title="Today's menu">
          <MenuWindow
            meals={meals}
            start={menuStart}
            chosen={meal}
            onDone={(message, texts) => {
              const andSave = menu === "save" && Boolean(texts[meal]?.trim());
              setMenu(null);
              if (andSave) save();
              else onNotice(message);
            }}
          />
        </Modal>
      )}
    </div>
  );
}

/** Once a day per child (Day details): every child here, each with their own Save. */
export function DayPanel({ board, section, here, onSaved }: { board: Board; section: RoutineSection; here: BoardChild[]; onSaved: (m: string) => void }) {
  if (here.length === 0) return <p className="text-[13px] text-nq-ink3">Mark who&apos;s here first.</p>;
  return (
    <ul className="divide-y divide-nq-line">
      {here.map((c) => (
        <li key={c.id} className="py-3 first:pt-0 last:pb-0">
          <p className="mb-2 text-sm font-medium">{nameOf(c)}</p>
          <DayFields board={board} section={section} childId={c.id} onSaved={onSaved} />
        </li>
      ))}
    </ul>
  );
}

function DayFields({ board, section, childId, onSaved }: { board: Board; section: RoutineSection; childId: string; onSaved: (m: string) => void }) {
  const [answers, setAnswers] = useState<Answers>(() => board.days.find((d) => d.childId === childId)?.details[section.key] ?? {});
  const { pending, error, run } = useAction();
  return (
    <div className="space-y-2">
      <SectionFields section={section} answers={answers} onChange={setAnswers} />
      <FormError message={error} />
      <Button type="button" size="sm" variant="outline" disabled={pending} onClick={() => run(() => saveDetails(childId, board.day, section.key, answers), onSaved)}>
        {pending ? "Saving..." : "Save"}
      </Button>
    </div>
  );
}
