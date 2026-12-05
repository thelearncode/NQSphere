"use client";

import { useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/app-shell/modal";
import { Panel, Pill } from "@/components/app-shell/page-parts";
import { Field, FormError, selectClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { DaysPicker, DaysShort } from "@/components/children/days";
import type { Dates } from "@/components/children/children-screen";
import { formatDate } from "@/lib/date-format";
import { deleteCare, saveCare } from "@/lib/children/actions";
import { hoursText, type CareRow } from "@/lib/children/types";

/**
 * Cared for by (docs/base-ninos-padres.md, point 3): one row per educator, with days, hours, from and to. Who sees the
 * child comes from these rows. The Service Admin changes every row; a coordinator, the rows of her educators.
 */
export function CarePanel({
  childId,
  rows,
  educators,
  canEdit,
  dates,
}: {
  childId: string;
  rows: CareRow[];
  /** The educators the person may choose (empty: can't change). */
  educators: { value: string; label: string }[];
  canEdit: boolean;
  dates: Dates;
}) {
  const [open, setOpen] = useState<CareRow | "new" | null>(null);
  const f = (d: string) => formatDate(d, dates.dateFormat, dates.timeZone);
  const mine = new Set(educators.map((e) => e.value));
  const sorted = [...rows].sort((a, b) => {
    const ended = (r: CareRow) => (r.endsOn && r.endsOn < dates.today ? 1 : 0);
    return ended(a) - ended(b) || a.startsOn.localeCompare(b.startsOn);
  });

  return (
    <>
      <div className="mb-3 flex items-center justify-between text-[13px] text-nq-ink2">
        <span>Cared for by</span>
        {canEdit && educators.length > 0 && (
          <button type="button" onClick={() => setOpen("new")} className="inline-flex items-center gap-1 text-nq-acc hover:underline">
            <Plus className="size-3.5" strokeWidth={1.75} /> Add
          </button>
        )}
      </div>
      <Panel className="divide-y divide-nq-line px-0 py-0">
        {sorted.length === 0 && <p className="px-5 py-3.5 text-sm text-nq-bad">No educator yet.</p>}
        {sorted.map((r) => {
          const ended = r.endsOn !== null && r.endsOn < dates.today;
          const future = r.startsOn > dates.today;
          return (
            <div key={r.id} className={`space-y-1.5 px-5 py-3.5 text-sm ${ended ? "opacity-60" : ""}`}>
              <div className="flex items-center gap-2">
                <span className="font-medium">{r.educatorName}</span>
                {ended && <Pill>Ended</Pill>}
                {future && <Pill tone="accent">Starts {f(r.startsOn)}</Pill>}
                {canEdit && mine.has(r.educatorId) && (
                  <button
                    type="button"
                    onClick={() => setOpen(r)}
                    aria-label="Change"
                    className="ml-auto rounded p-1 text-nq-ink3 hover:bg-nq-hover hover:text-nq-ink2"
                  >
                    <Pencil className="size-3.5" strokeWidth={1.75} />
                  </button>
                )}
              </div>
              <div className="flex items-center gap-3">
                <DaysShort days={r.days} />
                {hoursText(r.startTime, r.endTime) && <span className="text-nq-ink2">{hoursText(r.startTime, r.endTime)}</span>}
              </div>
              <p className="text-xs text-nq-ink3">
                From {f(r.startsOn)} · {r.endsOn ? `last day ${f(r.endsOn)}` : "no end"}
              </p>
            </div>
          );
        })}
      </Panel>
      {canEdit && (
        <p className="mt-2 text-xs text-nq-ink3">
          A child can be with more than one educator. The educator, her coordinators, her assistants and her relief see
          the child from these rows.
        </p>
      )}
      <Modal open={open !== null} onClose={() => setOpen(null)} title={open === "new" ? "Add an educator" : "Cared for by"}>
        {open !== null && (
          <CareForm
            childId={childId}
            row={open === "new" ? null : open}
            educators={educators}
            today={dates.today}
            onDone={() => setOpen(null)}
          />
        )}
      </Modal>
    </>
  );
}

function CareForm({
  childId,
  row,
  educators,
  today,
  onDone,
}: {
  childId: string;
  row: CareRow | null;
  educators: { value: string; label: string }[];
  today: string;
  onDone: () => void;
}) {
  const [educatorId, setEducatorId] = useState(row?.educatorId ?? (educators.length === 1 ? educators[0].value : ""));
  const [days, setDays] = useState<string[]>(row?.days ?? []);
  const [startTime, setStartTime] = useState(row?.startTime ?? "");
  const [endTime, setEndTime] = useState(row?.endTime ?? "");
  const [startsOn, setStartsOn] = useState(row?.startsOn ?? today);
  const [endsOn, setEndsOn] = useState(row?.endsOn ?? "");
  const { pending, error, run } = useAction();

  return (
    <div className="space-y-3.5">
      <Field label="Educator" htmlFor="cf-educator">
        <select id="cf-educator" value={educatorId} onChange={(e) => setEducatorId(e.target.value)} className={selectClass}>
          <option value="">Choose...</option>
          {educators.map((e) => (
            <option key={e.value} value={e.value}>
              {e.label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Days" htmlFor="cf-days">
        <DaysPicker id="cf-days" value={days} onChange={setDays} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Arrives (optional)" htmlFor="cf-in">
          <Input id="cf-in" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
        </Field>
        <Field label="Leaves (optional)" htmlFor="cf-out">
          <Input id="cf-out" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
        </Field>
        <Field label="From" htmlFor="cf-from">
          <Input id="cf-from" type="date" value={startsOn} onChange={(e) => setStartsOn(e.target.value)} />
        </Field>
        <Field label="Last day (optional)" htmlFor="cf-to" hint="Empty: no end.">
          <Input id="cf-to" type="date" value={endsOn} onChange={(e) => setEndsOn(e.target.value)} />
        </Field>
      </div>
      <FormError message={error} />
      <div className="flex items-center gap-2 pt-1">
        {row && (
          <Button
            variant="outline"
            className="text-nq-bad"
            disabled={pending}
            onClick={() => {
              if (window.confirm("Delete this row? Use it only for a mistake: to end it, give it a last day.")) {
                run(() => deleteCare(childId, row.id), onDone);
              }
            }}
          >
            Delete
          </Button>
        )}
        <span className="flex-1" />
        <Button variant="outline" onClick={onDone} disabled={pending}>
          Cancel
        </Button>
        <Button
          disabled={pending}
          onClick={() =>
            run(() => saveCare(childId, row?.id ?? null, { educatorId, days, startTime, endTime, startsOn, endsOn }), onDone)
          }
        >
          {pending ? "Saving..." : "Save"}
        </Button>
      </div>
    </div>
  );
}
