"use client";

import { useEffect, useMemo, useState } from "react";
import { Moon, Pencil, Sun, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { dayTitle } from "@/lib/calendar/days";
import type { Answers } from "@/lib/forms/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormError, Notice, selectClass } from "@/components/app-shell/form-parts";
import { Modal } from "@/components/app-shell/modal";
import { Panel, Pill, SectionLabel } from "@/components/app-shell/page-parts";
import { useAction } from "@/components/app-shell/use-action";
import { tones } from "@/components/daily-routine/icons";
import { firstAnswers, SectionBadge, SectionFields } from "@/components/daily-routine/parts";
import { addEntries, checkSleep, deleteEntry, editEntry, saveDetails, setHere, wakeUp } from "@/lib/daily-routine/actions";
import type { Board, BoardChild } from "@/lib/daily-routine/read";
import {
  boardSections,
  careDaysText,
  checkSectionOf,
  checkState,
  detailsText,
  entryText,
  isMeals,
  isSleep,
  MEAL_KEY,
  newestFirst,
  nowIn,
  perChildField,
  proposedMeal,
  type Entry,
  type MealNames,
  type RoutineSection,
} from "@/lib/daily-routine/model";

// The board of Daily Routine (docs/base-daily-routine.md, NQSphere 10/12/2026; mockup nqsphere-care-daily-routine.html
// #educator): one screen per day. Who's here, the strip of sections (one panel open at a time), the children asleep with
// their checks, what was written (newest first) and the children here. The educator, her coordinator and who manages
// the team use the same board; the coordinator opens it from her list.

type Props = {
  board: Board;
  /** The sections the service uses (the sleep checks included). */
  sections: RoutineSection[];
  /** Every section of the design, to name entries of a section turned off. */
  named: RoutineSection[];
  meals: { keys: string[]; names: MealNames };
  /** What the educator published in her Weekly Menu for that day: meal -> text. */
  planned: Record<string, string>;
  today: string;
  timeZone: string;
};

const nameOf = (c: Pick<BoardChild, "firstName" | "lastName"> | undefined) => (c ? `${c.firstName} ${c.lastName}`.trim() : "Child");

export function RoutineBoard({ board, sections, named, meals, planned, today, timeZone }: Props) {
  const isToday = board.day === today;
  const [clock, setClock] = useState(() => nowIn(timeZone));
  useEffect(() => {
    const t = setInterval(() => setClock(nowIn(timeZone)), 30_000);
    return () => clearInterval(t);
  }, [timeZone]);
  const defaultTime = () => (isToday ? nowIn(timeZone) : "");

  const [panel, setPanel] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [editing, setEditing] = useState<Entry | null>(null);
  const [childOpen, setChildOpen] = useState<string | null>(null);
  const [hereOpen, setHereOpen] = useState(false);
  const [checking, setChecking] = useState<string[] | null>(null);
  const [waking, setWaking] = useState<string[] | null>(null);

  const byKey = useMemo(() => new Map(named.map((s) => [s.key, s])), [named]);
  const buttons = boardSections(sections);
  const checkSection = checkSectionOf(sections);
  const sleep = sections.find(isSleep);
  const childById = new Map(board.children.map((c) => [c.id, c]));
  const here = board.days.map((d) => childById.get(d.childId) ?? { id: d.childId, firstName: "Child", lastName: "", expected: false, days: [], start: null, end: null });
  here.sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
  const entries = [...board.entries].sort(newestFirst);
  const asleep = entries.filter((e) => isSleep({ key: e.section }) && e.end === null);
  const done = (m: string) => {
    setNotice(m);
    setPanel(null);
  };
  const open = buttons.find((s) => s.key === panel);

  return (
    <div>
      <Notice message={notice} onClose={() => setNotice(null)} />
      {!board.canWrite && (
        <p className="mb-4 rounded-lg bg-nq-page px-3.5 py-2.5 text-[13px] text-nq-ink2">
          You can read this board. Only {board.educatorName}, her coordinator and who manages the team write on it.
        </p>
      )}
      {board.canWrite && here.length === 0 && (
        <Panel className="mb-4 flex flex-wrap items-center gap-3 border-nq-acc/40 bg-nq-accbg">
          <Users className="size-5 text-nq-acc" strokeWidth={1.75} />
          <p className="flex-1 text-sm">
            <span className="font-medium">Who&apos;s here {isToday ? "today" : "that day"}?</span>{" "}
            <span className="text-nq-ink2">The children cared for on this day come ticked. Check and save, then add what happens.</span>
          </p>
          <Button type="button" onClick={() => setHereOpen(true)}>
            Who&apos;s here
          </Button>
        </Panel>
      )}

      {/* The strip: Who's here and one button per section. */}
      <div className="mb-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setHereOpen(true)}
          disabled={!board.canWrite}
          className="inline-flex items-center gap-2 rounded-[10px] border border-nq-line bg-white px-3 py-2 text-[13px] hover:bg-nq-page disabled:opacity-60"
        >
          <Users className="size-4 text-nq-ink2" strokeWidth={1.75} />
          Who&apos;s here
          <span className="rounded-full bg-nq-page px-1.5 text-xs text-nq-ink2">{here.length}</span>
        </button>
        {buttons.map((s) => {
          const on = panel === s.key;
          const t = tones(s.colour);
          return (
            <button
              key={s.key}
              type="button"
              disabled={!board.canWrite || here.length === 0}
              onClick={() => setPanel(on ? null : s.key)}
              aria-pressed={on}
              className="inline-flex items-center gap-2 rounded-[10px] border bg-white px-3 py-2 text-[13px] hover:bg-nq-page disabled:opacity-50"
              style={on ? { borderColor: t.fg, background: t.bg, color: t.fg } : undefined}
            >
              <SectionBadge section={s} size="sm" />
              {s.short}
            </button>
          );
        })}
      </div>

      {open && (
        <Panel className="mb-4" key={open.key}>
          <div className="mb-3 flex items-center gap-2.5">
            <SectionBadge section={open} />
            <p className="font-medium">{open.title}</p>
            <button type="button" onClick={() => setPanel(null)} className="ml-auto text-[13px] text-nq-ink3 hover:text-nq-ink">
              Close
            </button>
          </div>
          {open.how === "child" ? (
            <PerChildPanel
              board={board}
              section={open}
              here={here}
              meals={meals}
              planned={planned}
              savedMeals={new Set(entries.filter((e) => isMeals({ key: e.section })).map((e) => String(e.answers[MEAL_KEY] ?? "")))}
              defaultTime={defaultTime()}
              onDone={done}
            />
          ) : open.how === "day" ? (
            <DayPanel board={board} section={open} here={here} onDone={done} />
          ) : (
            <TickPanel
              board={board}
              section={open}
              here={open.how === "sleep" ? here.filter((c) => !asleep.some((e) => e.childId === c.id)) : here}
              defaultTime={defaultTime()}
              onDone={done}
            />
          )}
        </Panel>
      )}

      {asleep.length > 0 && sleep && (
        <Panel className="mb-4" >
          <div className="mb-2 flex items-center gap-2.5">
            <Moon className="size-4" style={{ color: tones(sleep.colour).fg }} strokeWidth={1.75} />
            <p className="font-medium">Asleep now</p>
            <span className="text-xs text-nq-ink3">Check every {sleep.every} min</span>
            {board.canWrite && (
              <span className="ml-auto flex gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setChecking(asleep.map((e) => e.id))}>
                  Check all asleep
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => setWaking(asleep.map((e) => e.id))}>
                  All awake
                </Button>
              </span>
            )}
          </div>
          <ul className="divide-y divide-nq-line">
            {asleep.map((e) => {
              const st = checkState(e, sleep.every, isToday ? clock : "23:59");
              return (
                <li key={e.id} className="flex flex-wrap items-center gap-3 py-2 text-sm">
                  <span className="min-w-[120px] font-medium">{nameOf(childById.get(e.childId))}</span>
                  <span className="text-nq-ink2">Fell asleep {e.at}</span>
                  <span className="text-nq-ink3">{st.last ? `Last check ${st.last}` : "No check yet"}</span>
                  {isToday && (st.due ? <Pill tone="warn">Check due {st.next}</Pill> : <span className="text-xs text-nq-ink3">Next {st.next}</span>)}
                  {board.canWrite && (
                    <span className="ml-auto flex gap-1.5">
                      <Button type="button" size="sm" variant="outline" onClick={() => setChecking([e.id])}>
                        Check
                      </Button>
                      <Button type="button" size="sm" variant="outline" onClick={() => setWaking([e.id])}>
                        <Sun className="size-3.5" strokeWidth={1.75} /> Woke up
                      </Button>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </Panel>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        <div>
          <SectionLabel label={isToday ? "Today so far" : "That day"} note={`${entries.length} ${entries.length === 1 ? "entry" : "entries"}`} />
          {entries.length === 0 ? (
            <Panel>
              <p className="text-[13px] text-nq-ink3">Nothing written yet. Choose a section above to add what happens.</p>
            </Panel>
          ) : (
            <ul className="space-y-1.5">
              {entries.map((e) => (
                <EntryRow
                  key={e.id}
                  entry={e}
                  section={byKey.get(e.section)}
                  childName={nameOf(childById.get(e.childId))}
                  meals={meals.names}
                  onEdit={board.canWrite ? () => setEditing(e) : undefined}
                />
              ))}
            </ul>
          )}
        </div>
        <div>
          <SectionLabel label={isToday ? "Here today" : "Here that day"} note={here.length} />
          <Panel className="px-0 py-1">
            {here.length === 0 ? (
              <p className="px-5 py-3 text-[13px] text-nq-ink3">Nobody marked yet.</p>
            ) : (
              <ul>
                {here.map((c) => {
                  const n = entries.filter((e) => e.childId === c.id).length;
                  const zz = asleep.some((e) => e.childId === c.id);
                  return (
                    <li key={c.id}>
                      <button
                        type="button"
                        onClick={() => setChildOpen(c.id)}
                        className="flex w-full items-center gap-2 px-5 py-2 text-left text-sm hover:bg-nq-page"
                      >
                        <span className="flex-1 font-medium">{nameOf(c)}</span>
                        {zz && <Pill tone="accent">Asleep</Pill>}
                        <span className="text-xs text-nq-ink3">{n}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
          <p className="mt-2 text-xs text-nq-ink3">Open a child to see their day and fill their day details.</p>
        </div>
      </div>

      <Modal open={hereOpen} onClose={() => setHereOpen(false)} title={`Who's here · ${isToday ? "today" : dayTitle(board.day)}`}>
        <WhosHere board={board} onDone={(m) => { setHereOpen(false); setNotice(m); }} />
      </Modal>
      <Modal open={editing !== null} onClose={() => setEditing(null)} title="Change the entry">
        {editing && (
          <EditEntry
            entry={editing}
            section={byKey.get(editing.section)}
            childName={nameOf(childById.get(editing.childId))}
            meals={meals}
            onDone={(m) => { setEditing(null); setNotice(m); }}
          />
        )}
      </Modal>
      <Modal open={checking !== null} onClose={() => setChecking(null)} title="Sleep check">
        {checking && (
          <SleepCheck
            asleep={asleep.filter((e) => checking.includes(e.id))}
            nameOf={(id) => nameOf(childById.get(id))}
            section={checkSection}
            defaultTime={defaultTime()}
            onDone={(m) => { setChecking(null); setNotice(m); }}
          />
        )}
      </Modal>
      <Modal open={waking !== null} onClose={() => setWaking(null)} title="Woke up">
        {waking && (
          <WakeUp
            asleep={asleep.filter((e) => waking.includes(e.id))}
            nameOf={(id) => nameOf(childById.get(id))}
            defaultTime={defaultTime()}
            onDone={(m) => { setWaking(null); setNotice(m); }}
          />
        )}
      </Modal>
      <Modal open={childOpen !== null} onClose={() => setChildOpen(null)} title={nameOf(childById.get(childOpen ?? ""))} wide>
        {childOpen && (
          <TheirDay
            board={board}
            child={childById.get(childOpen)}
            childId={childOpen}
            sections={sections}
            byKey={byKey}
            entries={entries.filter((e) => e.childId === childOpen)}
            meals={meals.names}
            onEdit={board.canWrite ? (e) => { setChildOpen(null); setEditing(e); } : undefined}
            onSaved={setNotice}
          />
        )}
      </Modal>
    </div>
  );
}

// ---- One entry

export function EntryRow({
  entry,
  section,
  childName,
  meals,
  onEdit,
}: {
  entry: Entry;
  section: RoutineSection | undefined;
  childName?: string;
  meals: MealNames;
  onEdit?: () => void;
}) {
  const t = tones(section?.colour);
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

// ---- The panels of the strip

function TimeField({ value, onChange, label = "Time" }: { value: string; onChange: (v: string) => void; label?: string }) {
  return (
    <label className="flex items-center gap-2 text-[13px] text-nq-ink2">
      {label}
      <Input type="time" value={value} onChange={(e) => onChange(e.target.value)} className="h-9 w-[120px]" required />
    </label>
  );
}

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

function TickPanel({
  board,
  section,
  here,
  defaultTime,
  onDone,
}: {
  board: Board;
  section: RoutineSection;
  here: BoardChild[];
  defaultTime: string;
  onDone: (m: string) => void;
}) {
  const [picked, setPicked] = useState<string[]>([]);
  const [at, setAt] = useState(defaultTime);
  const [answers, setAnswers] = useState<Answers>({});
  const { pending, error, run } = useAction();
  const sleeping = section.how === "sleep";
  if (here.length === 0) return <p className="text-[13px] text-nq-ink3">{sleeping ? "Everybody here is asleep." : "Mark who's here first."}</p>;
  return (
    <div className="space-y-4">
      <ChildChips kids={here} picked={picked} onChange={setPicked} />
      <SectionFields section={section} answers={answers} onChange={setAnswers} />
      <FormError message={error} />
      <div className="flex flex-wrap items-center gap-3">
        <TimeField value={at} onChange={setAt} label={sleeping ? "Fell asleep at" : "Time"} />
        <Button
          type="button"
          disabled={pending || picked.length === 0}
          onClick={() =>
            run(
              () =>
                addEntries({
                  educatorId: board.educatorId,
                  day: board.day,
                  section: section.key,
                  at,
                  children: picked.map((childId) => ({ childId })),
                  answers,
                }),
              onDone,
            )
          }
        >
          {pending
            ? "Saving..."
            : `${sleeping ? "Fell asleep" : "Add"}${picked.length ? ` for ${picked.length} ${picked.length === 1 ? "child" : "children"}` : ""}`}
        </Button>
      </div>
    </div>
  );
}

function PerChildPanel({
  board,
  section,
  here,
  meals,
  planned,
  savedMeals,
  defaultTime,
  onDone,
}: {
  board: Board;
  section: RoutineSection;
  here: BoardChild[];
  meals: { keys: string[]; names: MealNames };
  planned: Record<string, string>;
  savedMeals: Set<string>;
  defaultTime: string;
  onDone: (m: string) => void;
}) {
  const field = perChildField(section);
  const withMeal = isMeals(section) && meals.keys.length > 0;
  const [meal, setMeal] = useState(() => (withMeal ? (proposedMeal(meals.keys, planned, savedMeals) ?? "") : ""));
  const [at, setAt] = useState(defaultTime);
  const [each, setEach] = useState<Record<string, string>>({});
  const [answers, setAnswers] = useState<Answers>({});
  const { pending, error, run } = useAction();
  if (here.length === 0) return <p className="text-[13px] text-nq-ink3">Mark who&apos;s here first.</p>;
  if (!field) return <p className="text-[13px] text-nq-ink3">This section has no one-choice question: fix its design in Master Data &gt; Forms.</p>;
  const t = tones(section.colour);
  const count = Object.values(each).filter(Boolean).length;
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
              <span className="text-nq-ink3">Nothing on the published menu for this meal.</span>
            )}
          </span>
        </div>
      )}
      <div className="rounded-[10px] border border-nq-line">
        <div className="flex items-center gap-2 border-b border-nq-line px-3 py-2 text-[13px] text-nq-ink2">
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
              <span className="w-36 text-sm font-medium">{nameOf(k)}</span>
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
            </li>
          ))}
        </ul>
      </div>
      <SectionFields section={section} answers={answers} onChange={setAnswers} skip={field.key} />
      <FormError message={error} />
      <div className="flex flex-wrap items-center gap-3">
        <TimeField value={at} onChange={setAt} />
        <Button
          type="button"
          disabled={pending || count === 0}
          onClick={() =>
            run(
              () =>
                addEntries({
                  educatorId: board.educatorId,
                  day: board.day,
                  section: section.key,
                  at,
                  children: here.map((k) => ({ childId: k.id, answer: each[k.id] })),
                  answers,
                  meal: withMeal ? meal : undefined,
                }),
              onDone,
            )
          }
        >
          {pending ? "Saving..." : `Save${count ? ` for ${count} ${count === 1 ? "child" : "children"}` : ""}`}
        </Button>
        <span className="text-xs text-nq-ink3">A child left without an answer gets no entry.</span>
      </div>
    </div>
  );
}

function DayPanel({
  board,
  section,
  here,
  onDone,
  only,
}: {
  board: Board;
  section: RoutineSection;
  here: BoardChild[];
  onDone: (m: string) => void;
  only?: string;
}) {
  const [childId, setChildId] = useState(only ?? here[0]?.id ?? "");
  const saved = (id: string) => board.days.find((d) => d.childId === id)?.details[section.key] ?? {};
  const [answers, setAnswers] = useState<Answers>(() => saved(childId));
  const { pending, error, run } = useAction();
  if (!childId) return <p className="text-[13px] text-nq-ink3">Mark who&apos;s here first.</p>;
  return (
    <div className="space-y-4">
      {!only && (
        <label className="flex items-center gap-2 text-[13px] text-nq-ink2">
          Child
          <select
            value={childId}
            onChange={(e) => {
              setChildId(e.target.value);
              setAnswers(saved(e.target.value));
            }}
            className={cn(selectClass, "w-56")}
          >
            {here.map((k) => (
              <option key={k.id} value={k.id}>
                {nameOf(k)}
              </option>
            ))}
          </select>
        </label>
      )}
      <SectionFields section={section} answers={answers} onChange={setAnswers} />
      <FormError message={error} />
      <Button type="button" disabled={pending} onClick={() => run(() => saveDetails(childId, board.day, section.key, answers), onDone)}>
        {pending ? "Saving..." : `Save ${section.short.toLowerCase()}`}
      </Button>
    </div>
  );
}

// ---- The windows

function WhosHere({ board, onDone }: { board: Board; onDone: (m: string) => void }) {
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

function SleepCheck({
  asleep,
  nameOf: name,
  section,
  defaultTime,
  onDone,
}: {
  asleep: Entry[];
  nameOf: (id: string) => string;
  section: RoutineSection | null;
  defaultTime: string;
  onDone: (m: string) => void;
}) {
  const [at, setAt] = useState(defaultTime);
  const [answers, setAnswers] = useState<Answers>(() => firstAnswers(section));
  const { pending, error, run } = useAction();
  return (
    <div className="space-y-4">
      <p className="text-sm">{asleep.map((e) => name(e.childId)).join(", ")}</p>
      {section && <SectionFields section={section} answers={answers} onChange={setAnswers} />}
      <FormError message={error} />
      <div className="flex items-center justify-between gap-3">
        <TimeField value={at} onChange={setAt} />
        <Button type="button" disabled={pending} onClick={() => run(() => checkSleep(asleep.map((e) => e.id), at, answers), onDone)}>
          {pending ? "Saving..." : "Save check"}
        </Button>
      </div>
    </div>
  );
}

function WakeUp({
  asleep,
  nameOf: name,
  defaultTime,
  onDone,
}: {
  asleep: Entry[];
  nameOf: (id: string) => string;
  defaultTime: string;
  onDone: (m: string) => void;
}) {
  const [at, setAt] = useState(defaultTime);
  const { pending, error, run } = useAction();
  return (
    <div className="space-y-4">
      <p className="text-sm">{asleep.map((e) => `${name(e.childId)} (asleep ${e.at})`).join(", ")}</p>
      <FormError message={error} />
      <div className="flex items-center justify-between gap-3">
        <TimeField value={at} onChange={setAt} label="Woke up at" />
        <Button type="button" disabled={pending} onClick={() => run(() => wakeUp(asleep.map((e) => e.id), at), onDone)}>
          {pending ? "Saving..." : "Save"}
        </Button>
      </div>
    </div>
  );
}

function EditEntry({
  entry,
  section,
  childName,
  meals,
  onDone,
}: {
  entry: Entry;
  section: RoutineSection | undefined;
  childName: string;
  meals: { keys: string[]; names: MealNames };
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
  return (
    <div className="space-y-4">
      <p className="flex items-center gap-2 text-sm">
        <SectionBadge section={section} size="sm" />
        <span className="font-medium">{childName}</span> · {section.title}
      </p>
      <div className="flex flex-wrap gap-4">
        <TimeField value={at} onChange={setAt} label={sleeping ? "Fell asleep" : "Time"} />
        {sleeping && <TimeField value={end} onChange={setEnd} label="Woke up" />}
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
        <p className="text-xs text-nq-ink3">Sleep checks: {entry.checks.map((c) => `${c.at}${c.by ? ` (${c.by})` : ""}`).join(", ")}</p>
      )}
      {entry.edits.length > 0 && (
        <div className="rounded-lg bg-nq-page px-3 py-2 text-xs text-nq-ink2">
          <p className="mb-1 font-medium">Before</p>
          {entry.edits.map((e, i) => (
            <p key={i}>
              {e.was} <span className="text-nq-ink3">· changed by {e.by || "someone"}</span>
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

function TheirDay({
  board,
  child,
  childId,
  sections,
  byKey,
  entries,
  meals,
  onEdit,
  onSaved,
}: {
  board: Board;
  child: BoardChild | undefined;
  childId: string;
  sections: RoutineSection[];
  byKey: Map<string, RoutineSection>;
  entries: Entry[];
  meals: MealNames;
  onEdit?: (e: Entry) => void;
  onSaved: (m: string) => void;
}) {
  const daySections = sections.filter((s) => s.how === "day");
  const row = board.days.find((d) => d.childId === childId);
  return (
    <div className="grid gap-5 md:grid-cols-[1fr_320px]">
      <div>
        <SectionLabel label="Their day" note={`${entries.length} ${entries.length === 1 ? "entry" : "entries"}`} />
        {entries.length === 0 ? (
          <p className="text-[13px] text-nq-ink3">Nothing written yet.</p>
        ) : (
          <ul className="space-y-1.5">
            {entries.map((e) => (
              <EntryRow key={e.id} entry={e} section={byKey.get(e.section)} meals={meals} onEdit={onEdit ? () => onEdit(e) : undefined} />
            ))}
          </ul>
        )}
      </div>
      <div className="space-y-4">
        {child && child.days.length > 0 && (
          <p className="text-xs text-nq-ink3">
            Cared for on {careDaysText(child.days)}
            {child.start && child.end ? `, ${child.start} – ${child.end}` : ""}
          </p>
        )}
        {daySections.map((s) => (
          <div key={s.key} className="rounded-[10px] border border-nq-line p-3">
            <p className="mb-2 flex items-center gap-2 text-sm font-medium">
              <SectionBadge section={s} size="sm" /> {s.title}
            </p>
            {board.canWrite ? (
              <DayPanel board={board} section={s} here={[]} only={childId} onDone={onSaved} />
            ) : (
              <p className="text-[13px] text-nq-ink2">{detailsText(s, row?.details[s.key]) || "Nothing yet."}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
