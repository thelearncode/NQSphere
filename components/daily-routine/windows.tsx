"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import type { Answers } from "@/lib/forms/types";
import { Button } from "@/components/ui/button";
import { FormError, selectClass, textareaClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { firstAnswers, nameOf, SectionBadge, SectionFields, TimeField, useTime } from "@/components/daily-routine/parts";
import { changeTodayMenu, checkSleep, deleteEntry, editEntry, setHere, wakeUp } from "@/lib/daily-routine/actions";
import type { Board } from "@/lib/daily-routine/read";
import {
  careDaysText,
  detailsText,
  isMeals,
  isSleep,
  MEAL_KEY,
  type Entry,
  type MealNames,
  type RoutineSection,
} from "@/lib/daily-routine/model";

// The windows of the board of Daily Routine (docs/base-daily-routine.md, NQSphere 10/12/2026): who's here, today's menu,
// the sleep check, woke up and changing an entry.

export function WhosHere({ board, onDone }: { board: Board; onDone: (m: string) => void }) {
  const marked = new Set(board.days.map((d) => d.childId));
  const [picked, setPicked] = useState<string[]>(() =>
    board.children.filter((c) => (marked.size ? marked.has(c.id) : c.expected)).map((c) => c.id),
  );
  const { pending, error, run } = useAction();
  if (board.children.length === 0) {
    return <p className="text-[13px] text-nq-ink3">No children are cared for by {board.educatorName} on this day (Cared for by, in each child&apos;s file).</p>;
  }
  return (
    <div className="space-y-4">
      <p className="text-[13px] text-nq-ink2">
        {marked.size ? "Who was marked." : "The children cared for on this day of the week come ticked."} A child with something written stays here.
      </p>
      <ul className="divide-y divide-nq-line rounded-[10px] border border-nq-line">
        {board.children.map((c) => (
          <li key={c.id}>
            <label className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm">
              <input
                type="checkbox"
                checked={picked.includes(c.id)}
                onChange={(e) => setPicked(e.target.checked ? [...picked, c.id] : picked.filter((x) => x !== c.id))}
                className="size-4 accent-[hsl(var(--primary))]"
              />
              <span className="flex-1 font-medium">{nameOf(c)}</span>
              <span className="text-xs text-nq-ink3">{c.days.length ? careDaysText(c.days) : "Not in Cared for by"}</span>
            </label>
          </li>
        ))}
      </ul>
      <FormError message={error} />
      <div className="flex justify-end">
        <Button
          type="button"
          disabled={pending}
          onClick={() =>
            run(
              () => setHere(board.educatorId, board.day, picked, board.children.map((c) => c.id).filter((id) => !picked.includes(id))),
              onDone,
            )
          }
        >
          {pending ? "Saving..." : `Save · ${picked.length} here`}
        </Button>
      </div>
    </div>
  );
}

/** "Change menu" from Meals (Irene, 28/11/2026): today's meals of the Weekly Menu; publishing changes only today. */
export function MenuWindow({
  meals,
  start,
  chosen,
  onDone,
}: {
  meals: { keys: string[]; names: MealNames };
  start: Record<string, string>;
  /** The meal being written: the cursor goes there. */
  chosen: string;
  onDone: (m: string, texts: Record<string, string>) => void;
}) {
  const [texts, setTexts] = useState(start);
  const { pending, error, run } = useAction();
  return (
    <div className="space-y-3">
      <p className="text-[13px] text-nq-ink2">Your Weekly Menu for today. Only today is published: the parents see what changed.</p>
      {meals.keys.map((k) => (
        <label key={k} className="block text-[13px] text-nq-ink2">
          {meals.names[k]}
          <textarea
            autoFocus={k === chosen}
            rows={2}
            maxLength={500}
            value={texts[k] ?? ""}
            onChange={(e) => setTexts({ ...texts, [k]: e.target.value })}
            className={cn(textareaClass, "mt-1 min-h-0")}
          />
        </label>
      ))}
      <FormError message={error} />
      <div className="flex justify-end">
        <Button type="button" disabled={pending} onClick={() => run(() => changeTodayMenu(texts), (m) => onDone(m, texts))}>
          {pending ? "Publishing..." : "Publish today's menu"}
        </Button>
      </div>
    </div>
  );
}

/** The check of the children asleep: each one with their own answers, ticked as "fine" (Irene, 04/12/2026). */
export function SleepCheck({
  asleep,
  nameOf: name,
  section,
  clock,
  timeZone,
  onDone,
}: {
  asleep: Entry[];
  nameOf: (id: string) => string;
  section: RoutineSection | null;
  clock: string;
  timeZone: string;
  onDone: (m: string) => void;
}) {
  const time = useTime(clock, timeZone);
  const [answers, setAnswers] = useState<Record<string, Answers>>(() => Object.fromEntries(asleep.map((e) => [e.id, firstAnswers(section)])));
  const { pending, error, run } = useAction();
  return (
    <div className="space-y-4">
      <p className="text-[13px] text-nq-ink2">Everything comes ticked as fine: change only what is not.</p>
      <ul className="divide-y divide-nq-line">
        {asleep.map((e) => (
          <li key={e.id} className="space-y-2 py-3 first:pt-0">
            <p className="text-sm">
              <span className="font-medium">{name(e.childId)}</span>
              <span className="text-nq-ink3">
                {" "}
                · asleep since {e.at}
                {e.checks.length ? ` · last check ${e.checks.at(-1)!.at}` : ""}
              </span>
            </p>
            {section && (
              <SectionFields section={section} answers={answers[e.id] ?? {}} onChange={(a) => setAnswers((all) => ({ ...all, [e.id]: a }))} />
            )}
          </li>
        ))}
      </ul>
      <FormError message={error} />
      <div className="flex items-center justify-between gap-3">
        <TimeField value={time.at} onChange={time.setAt} />
        <Button
          type="button"
          disabled={pending || asleep.length === 0}
          onClick={() => run(() => checkSleep(asleep.map((e) => ({ id: e.id, answers: answers[e.id] ?? {} })), time.now()), onDone)}
        >
          {pending ? "Saving..." : `Save check for ${asleep.length} ${asleep.length === 1 ? "child" : "children"}`}
        </Button>
      </div>
    </div>
  );
}

export function WakeUp({
  asleep,
  nameOf: name,
  clock,
  timeZone,
  onDone,
}: {
  asleep: Entry[];
  nameOf: (id: string) => string;
  clock: string;
  timeZone: string;
  onDone: (m: string) => void;
}) {
  const time = useTime(clock, timeZone);
  const { pending, error, run } = useAction();
  return (
    <div className="space-y-4">
      <p className="text-sm">{asleep.map((e) => `${name(e.childId)} (asleep ${e.at})`).join(", ")}</p>
      <FormError message={error} />
      <div className="flex items-center justify-between gap-3">
        <TimeField value={time.at} onChange={time.setAt} label="Woke up at" />
        <Button type="button" disabled={pending} onClick={() => run(() => wakeUp(asleep.map((e) => e.id), time.now()), onDone)}>
          {pending ? "Saving..." : "Save"}
        </Button>
      </div>
    </div>
  );
}

export function EditEntry({
  entry,
  section,
  checkSection,
  childName,
  meals,
  timeZone,
  onDone,
}: {
  entry: Entry;
  section: RoutineSection | undefined;
  checkSection: RoutineSection | null;
  childName: string;
  meals: { keys: string[]; names: MealNames };
  timeZone: string;
  onDone: (m: string) => void;
}) {
  const [at, setAt] = useState(entry.at);
  const [end, setEnd] = useState(entry.end ?? "");
  const [answers, setAnswers] = useState<Answers>(entry.answers);
  const [meal, setMeal] = useState(String(entry.answers[MEAL_KEY] ?? ""));
  const [sure, setSure] = useState(false);
  const { pending, error, run } = useAction();
  if (!section) return <p className="text-[13px] text-nq-ink3">This section is not in the design any more.</p>;
  const sleeping = isSleep(section);
  const when = new Intl.DateTimeFormat("en-GB", { timeZone, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  return (
    <div className="space-y-4">
      <p className="flex items-center gap-2 text-sm">
        <SectionBadge section={section} size="sm" />
        <span className="font-medium">{childName}</span> · {section.title}
      </p>
      <div className="flex flex-wrap gap-4">
        <TimeField value={at} onChange={setAt} label={sleeping ? "Fell asleep" : "Time"} />
        {sleeping && <TimeField value={end} onChange={setEnd} label="Woke up" required={false} />}
      </div>
      {isMeals(section) && meals.keys.length > 0 && (
        <label className="flex items-center gap-2 text-[13px] text-nq-ink2">
          Meal
          <select value={meal} onChange={(e) => setMeal(e.target.value)} className={cn(selectClass, "w-48")}>
            {meals.keys.map((k) => (
              <option key={k} value={k}>
                {meals.names[k]}
              </option>
            ))}
          </select>
        </label>
      )}
      <SectionFields section={section} answers={answers} onChange={setAnswers} />
      {entry.checks.length > 0 && (
        <div className="rounded-lg bg-nq-page px-3 py-2 text-xs text-nq-ink2">
          <p className="mb-1 font-medium">Sleep checks</p>
          {entry.checks.map((c, i) => (
            <p key={i}>
              {c.at}
              {checkSection ? ` · ${detailsText(checkSection, c.answers)}` : ""}
              {c.by ? <span className="text-nq-ink3"> · {c.by}</span> : null}
            </p>
          ))}
        </div>
      )}
      {entry.edits.length > 0 && (
        <div className="rounded-lg bg-nq-page px-3 py-2 text-xs text-nq-ink2">
          <p className="mb-1 font-medium">Before (parents see it marked as Edited)</p>
          {entry.edits.map((e, i) => (
            <p key={i}>
              {e.was}{" "}
              <span className="text-nq-ink3">
                · changed by {e.by || "someone"}
                {Number.isNaN(Date.parse(e.at)) ? "" : ` on ${when.format(new Date(e.at))}`}
              </span>
            </p>
          ))}
        </div>
      )}
      <FormError message={error} />
      <div className="flex items-center justify-between gap-3">
        {sure ? (
          <span className="flex items-center gap-2 text-[13px]">
            Delete it?
            <Button type="button" variant="destructive" size="sm" disabled={pending} onClick={() => run(() => deleteEntry(entry.id), onDone)}>
              Yes, delete
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => setSure(false)}>
              No
            </Button>
          </span>
        ) : (
          <Button type="button" variant="outline" onClick={() => setSure(true)} className="text-nq-bad">
            Delete
          </Button>
        )}
        <Button
          type="button"
          disabled={pending}
          onClick={() => run(() => editEntry({ id: entry.id, at, end: sleeping && end ? end : null, answers, meal: meal || undefined }), onDone)}
        >
          {pending ? "Saving..." : "Save"}
        </Button>
      </div>
    </div>
  );
}
