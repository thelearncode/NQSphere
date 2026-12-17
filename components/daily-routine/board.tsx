"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Moon, Sun, Users } from "lucide-react";
import { dayTitle } from "@/lib/calendar/days";
import { todayIn } from "@/lib/time-zones";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/app-shell/form-parts";
import { Modal } from "@/components/app-shell/modal";
import { Panel, Pill, SectionLabel } from "@/components/app-shell/page-parts";
import { tones } from "@/components/daily-routine/icons";
import { EntryRow, nameOf, SectionBadge } from "@/components/daily-routine/parts";
import { DayPanel, NeedTags, PerChildPanel, TickPanel } from "@/components/daily-routine/panels";
import { EditEntry, SleepCheck, WakeUp, WhosHere } from "@/components/daily-routine/windows";
import { ParentTimeline } from "@/components/daily-routine/timeline";
import type { Board, Need } from "@/lib/daily-routine/read";
import {
  boardSections,
  careDaysText,
  checkSectionOf,
  checkState,
  durationText,
  entryText,
  isMeals,
  isSleep,
  MEAL_KEY,
  newestFirst,
  nowIn,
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
  /** The medical conditions of the children: child id -> names. */
  needs: Record<string, Need[]>;
  /** What "Change menu" starts with: only the educator, on her board of today. null = not here. */
  menuStart: Record<string, string> | null;
  today: string;
  timeZone: string;
};

/** The section of the nappies in the standard design: its last entry is shown in "Here today". */
const NAPPY_SECTION = "nappy";

export function RoutineBoard({ board, sections, named, meals, planned, needs, menuStart, today, timeZone }: Props) {
  const router = useRouter();
  const isToday = board.day === today;
  const [now, setNow] = useState(() => nowIn(timeZone));
  // The clock of the board. A board left open overnight reloads itself (Irene, 29/11/2026).
  useEffect(() => {
    const tick = () => {
      setNow(nowIn(timeZone));
      if (todayIn(timeZone) !== today) router.refresh();
    };
    const t = setInterval(tick, 30_000);
    window.addEventListener("focus", tick);
    return () => {
      clearInterval(t);
      window.removeEventListener("focus", tick);
    };
  }, [timeZone, today, router]);
  const clock = isToday ? now : "";

  const [panel, setPanel] = useState<string | null>(null);
  // A new number after each save: the panel stays open and empty again.
  const [round, setRound] = useState(0);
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
  const mealSection = sections.find(isMeals);
  const nappy = sections.find((s) => s.key === NAPPY_SECTION);
  const childById = new Map(board.children.map((c) => [c.id, c]));
  const here = board.days.map((d) => childById.get(d.childId) ?? { id: d.childId, firstName: "Child", lastName: "", expected: false, days: [], start: null, end: null });
  here.sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
  const entries = [...board.entries].sort(newestFirst);
  const asleep = entries.filter((e) => isSleep({ key: e.section }) && e.end === null);
  const open = buttons.find((s) => s.key === panel);
  // With a section open, the list below is of that section only.
  const only = open && open.how !== "day" ? open : null;
  const listed = only ? entries.filter((e) => e.section === only.key) : entries;
  const saved = (m: string) => {
    setNotice(m);
    setRound((r) => r + 1);
  };
  const countOf = (s: RoutineSection) =>
    s.how === "day" ? board.days.filter((d) => d.details[s.key]).length : entries.filter((e) => e.section === s.key).length;
  const lastOf = (childId: string, s: RoutineSection) => entries.find((e) => e.childId === childId && e.section === s.key);
  const opened = childOpen ? childById.get(childOpen) : undefined;

  return (
    <div>
      <Notice message={notice} onClose={() => setNotice(null)} />
      {!board.canWrite && (
        <p className="mb-4 rounded-lg bg-nq-page px-3.5 py-2.5 text-[13px] text-nq-ink2">
          You can read this board. Only {board.educatorName}, her coordinator and who manages the team write on it.
        </p>
      )}
      {board.canWrite && !isToday && (
        <p className="mb-4 rounded-lg bg-nq-page px-3.5 py-2.5 text-[13px] text-nq-ink2">
          A past day. Add what was missed with its time, or change a mistake with the pencil. Parents see a change marked as Edited.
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

      {/* The strip: Who's here and one button per section, with what is written in each. */}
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
          const n = countOf(s);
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
              {n > 0 && (
                <span className="rounded-full px-1.5 text-xs" style={{ background: t.bg, color: t.fg }}>
                  {n}
                </span>
              )}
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
              key={round}
              board={board}
              section={open}
              here={here}
              clock={clock}
              timeZone={timeZone}
              meals={meals}
              planned={planned}
              needs={needs}
              menuStart={menuStart}
              onNotice={setNotice}
              savedMeals={new Set(entries.filter((e) => isMeals({ key: e.section })).map((e) => String(e.answers[MEAL_KEY] ?? "")))}
              onDone={saved}
            />
          ) : open.how === "day" ? (
            <DayPanel board={board} section={open} here={here} onSaved={setNotice} />
          ) : (
            <TickPanel
              key={round}
              board={board}
              section={open}
              here={open.how === "sleep" && isToday ? here.filter((c) => !asleep.some((e) => e.childId === c.id)) : here}
              clock={clock}
              timeZone={timeZone}
              onDone={saved}
            />
          )}
        </Panel>
      )}

      {asleep.length > 0 && sleep && (
        <Panel className="mb-4">
          <div className="mb-2 flex flex-wrap items-center gap-2.5">
            <Moon className="size-4" style={{ color: tones(sleep.colour).fg }} strokeWidth={1.75} />
            <p className="font-medium">{isToday ? "Asleep now" : "Not marked as awake"}</p>
            {isToday && <span className="text-xs text-nq-ink3">Check every {sleep.every} min</span>}
            {board.canWrite && (
              <span className="ml-auto flex gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setChecking(asleep.map((e) => e.id))}>
                  Check all asleep ({asleep.length})
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => setWaking(asleep.map((e) => e.id))}>
                  All awake
                </Button>
              </span>
            )}
          </div>
          <ul className="divide-y divide-nq-line">
            {asleep.map((e) => {
              const st = checkState(e, sleep.every, isToday ? now : "23:59");
              const long = isToday ? durationText(e.at, now) : "";
              return (
                <li key={e.id} className="flex flex-wrap items-center gap-3 py-2 text-sm">
                  <span className="min-w-[120px] font-medium">{nameOf(childById.get(e.childId))}</span>
                  <span className="text-nq-ink2">
                    Asleep since {e.at}
                    {long && ` · ${long}`}
                  </span>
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
          <SectionLabel
            label={`${isToday ? "Today" : "That day"}${only ? ` · ${only.title}` : " so far"}`}
            note={`${listed.length} ${listed.length === 1 ? "entry" : "entries"} · newest first`}
          />
          {listed.length === 0 ? (
            <Panel>
              <p className="text-[13px] text-nq-ink3">
                {only ? "Nothing in this section yet." : "Nothing written yet. Choose a section above to add what happens."}
              </p>
            </Panel>
          ) : (
            <ul className="space-y-1.5">
              {listed.map((e) => (
                <EntryRow
                  key={e.id}
                  entry={e}
                  section={byKey.get(e.section)}
                  childName={nameOf(childById.get(e.childId))}
                  meals={meals.names}
                  planned={planned}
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
              <ul className="divide-y divide-nq-line">
                {here.map((c) => {
                  const zz = asleep.find((e) => e.childId === c.id);
                  const lastNappy = nappy && lastOf(c.id, nappy);
                  const lastMeal = mealSection && lastOf(c.id, mealSection);
                  return (
                    <li key={c.id} className="px-5 py-2.5 text-sm">
                      <div className="flex items-center gap-2">
                        <span className="flex-1 font-medium">{nameOf(c)}</span>
                        <button type="button" onClick={() => setChildOpen(c.id)} className="text-xs text-nq-acc hover:underline">
                          Their day
                        </button>
                      </div>
                      <NeedTags needs={needs[c.id]} />
                      <div className="mt-0.5 text-xs text-nq-ink3">
                        {zz && isToday && <p style={{ color: tones(sleep?.colour).fg }}>Asleep since {zz.at}</p>}
                        {nappy && (
                          <p>{lastNappy ? `${nappy.short} ${lastNappy.at} · ${entryText(nappy, lastNappy, meals.names)}` : `No nappy ${isToday ? "yet" : "written"}`}</p>
                        )}
                        {mealSection && <p>{lastMeal ? entryText(mealSection, lastMeal, meals.names) : `No meals ${isToday ? "yet" : "written"}`}</p>}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
          {board.canWrite && (
            <button type="button" onClick={() => setHereOpen(true)} className="mt-2 text-xs text-nq-acc hover:underline">
              Change who&apos;s here
            </button>
          )}
          <p className="mt-2 text-xs text-nq-ink3">Parents see each entry as soon as it is added.</p>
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
            checkSection={checkSection}
            childName={nameOf(childById.get(editing.childId))}
            meals={meals}
            timeZone={timeZone}
            onDone={(m) => { setEditing(null); setNotice(m); }}
          />
        )}
      </Modal>
      <Modal open={checking !== null} onClose={() => setChecking(null)} title="Sleep check" reading>
        {checking && (
          <SleepCheck
            asleep={asleep.filter((e) => checking.includes(e.id))}
            nameOf={(id) => nameOf(childById.get(id))}
            section={checkSection}
            clock={clock}
            timeZone={timeZone}
            onDone={(m) => { setChecking(null); setNotice(m); }}
          />
        )}
      </Modal>
      <Modal open={waking !== null} onClose={() => setWaking(null)} title="Woke up">
        {waking && (
          <WakeUp
            asleep={asleep.filter((e) => waking.includes(e.id))}
            nameOf={(id) => nameOf(childById.get(id))}
            clock={clock}
            timeZone={timeZone}
            onDone={(m) => { setWaking(null); setNotice(m); }}
          />
        )}
      </Modal>
      <Modal open={childOpen !== null} onClose={() => setChildOpen(null)} title={`${nameOf(opened)} · what parents see`} wide>
        {childOpen && (
          <div className="space-y-3">
            {opened && opened.days.length > 0 && (
              <p className="text-xs text-nq-ink3">
                Cared for on {careDaysText(opened.days)}
                {opened.start && opened.end ? `, ${opened.start} – ${opened.end}` : ""}
              </p>
            )}
            <ParentTimeline
              entries={entries.filter((e) => e.childId === childOpen)}
              sections={named}
              details={board.days.find((d) => d.childId === childOpen)?.details ?? {}}
              meals={meals.names}
              planned={planned}
            />
          </div>
        )}
      </Modal>
    </div>
  );
}
