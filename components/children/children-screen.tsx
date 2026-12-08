"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/app-shell/modal";
import { Pill } from "@/components/app-shell/page-parts";
import { Field, FormError, selectClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
import { DaysPicker, DaysShort } from "@/components/children/days";
import { formatDate, type DateFormat } from "@/lib/date-format";
import { addChild } from "@/lib/children/actions";
import type { ChildListRow } from "@/lib/children/read";
import { ageOf, hoursText, NEEDS, openRows, STATUS_LABEL, type ChildStatus } from "@/lib/children/types";

type Tab = "current" | "starting" | "left";
const TAB_OF: Record<ChildStatus, Tab> = { active: "current", leaving: "current", none: "current", starting: "starting", left: "left" };
const TABS: { key: Tab; label: string }[] = [
  { key: "current", label: "Current" },
  { key: "starting", label: "Starting" },
  { key: "left", label: "Left" },
];

export type Dates = { dateFormat: DateFormat; timeZone: string; today: string };

/**
 * Master Data -> Children: the same list for everybody (docs/base-ninos-padres.md), with the children each person sees
 * (the database decides). Current, Starting and Left; Add a child for the Service Admin and the coordinators.
 */
export function ChildrenScreen({
  rows,
  educators,
  showEducator,
  showApp,
  dates,
}: {
  rows: ChildListRow[];
  /** Who can be chosen in "Add a child"; null = can't add children. */
  educators: { value: string; label: string }[] | null;
  /** More than one educator in the list (not for an educator who sees only hers). */
  showEducator: boolean;
  /** "In the app": not for an assistant or a relief. */
  showApp: boolean;
  dates: Dates;
}) {
  const [tab, setTab] = useState<Tab>("current");
  const [adding, setAdding] = useState(false);
  const router = useRouter();
  const f = (d: string) => formatDate(d, dates.dateFormat, dates.timeZone);
  const count = (t: Tab) => rows.filter((r) => TAB_OF[r.status] === t).length;

  const columns: ListColumn[] = [
    { key: "name", label: "Name" },
    { key: "age", label: "Age" },
    ...(showEducator ? [{ key: "educator", label: "Educator" }] : []),
    { key: "days", label: "Days" },
    { key: "needs", label: "Documents it needs" },
    { key: "parents", label: "Parents" },
    ...(showApp ? [{ key: "app", label: "In the app" }] : []),
    { key: "status", label: "Status" },
  ];

  const listRows: ListRow[] = rows
    .filter((r) => TAB_OF[r.status] === tab)
    .map((r) => {
      const name = `${r.firstName} ${r.lastName}`.trim();
      const open = openRows(r.care, dates.today);
      const shown = open.length ? open : r.care;
      const days = [...new Set(shown.flatMap((c) => c.days))];
      const educatorNames = [...new Set(shown.map((c) => c.educatorName))];
      const status = STATUS_LABEL[r.status];
      const statusText =
        r.status === "leaving" && r.statusDay
          ? `Leaving ${f(r.statusDay)}`
          : r.status === "starting" && r.statusDay
            ? `Starts ${f(r.statusDay)}`
            : r.status === "left" && r.statusDay
              ? `Left ${f(r.statusDay)}`
              : status.label;
      return {
        id: r.id,
        onClick: () => router.push(`/master-data/children/${r.id}`),
        cells: {
          name: {
            value: name,
            show: (
              <Link href={`/master-data/children/${r.id}`} className="flex items-center gap-3" onClick={(e) => e.stopPropagation()}>
                <Initials name={name} />
                <span className="font-medium">{name}</span>
              </Link>
            ),
          },
          // Sorted and filtered by the years; shown as "3 y 4 m".
          age: {
            value: ageOf(r.dateOfBirth, dates.today, true)?.split(" ")[0] ?? null,
            show: ageOf(r.dateOfBirth, dates.today, true) ?? "—",
            text: ageOf(r.dateOfBirth, dates.today, true) ?? "",
          },
          educator: { value: educatorNames, show: <span className="text-nq-ink2">{educatorNames.join(", ") || "—"}</span> },
          days: {
            value: days.length ? days.join(" ") : null,
            show: <DaysShort days={days} title={shown.map((c) => hoursText(c.startTime, c.endTime)).filter(Boolean).join(", ")} />,
          },
          // The documents the child needs (Irene, 06/12/2026): each one filters on its own.
          needs: (() => {
            const labels = r.needs.map((n) => NEEDS.find((x) => x.key === n.need)?.short ?? n.need);
            return {
              value: labels,
              text: labels.join(", "),
              show: labels.length ? (
                <span className="flex flex-wrap gap-1">
                  {labels.map((l) => (
                    <Pill key={l} tone="warn">
                      {l}
                    </Pill>
                  ))}
                </span>
              ) : (
                <span className="text-nq-ink3">—</span>
              ),
            };
          })(),
          parents: { value: r.parents, show: <span className="text-nq-ink2">{r.parents.join(", ") || "—"}</span> },
          app: r.inApp.of
            ? {
                value: `${r.inApp.in} of ${r.inApp.of}`,
                show: <Pill tone={r.inApp.in === r.inApp.of ? "ok" : r.inApp.in ? "warn" : "neutral"}>{`${r.inApp.in} of ${r.inApp.of}`}</Pill>,
              }
            : { value: null, show: <span className="text-nq-ink3">—</span> },
          status: { value: statusText, show: <Pill tone={status.tone}>{statusText}</Pill> },
        },
      };
    });

  return (
    <>
      <div className="mb-3 inline-flex rounded-lg border border-nq-line bg-white p-0.5 text-sm">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`rounded-md px-3 py-1 ${tab === t.key ? "bg-nq-accbg font-medium text-nq-acc" : "text-nq-ink2 hover:bg-nq-page"}`}
          >
            {t.label}
            {t.key !== "current" && count(t.key) > 0 && <span className="ml-1 text-nq-ink3">({count(t.key)})</span>}
          </button>
        ))}
      </div>
      <DataList
        id="children"
        columns={columns}
        rows={listRows}
        empty={tab === "current" ? "No children yet." : tab === "starting" ? "No child starting later." : "No child has left."}
        noun={["child", "children"]}
        output={{ title: "Children", fileName: "children" }}
        actions={
          educators && (
            <Button onClick={() => setAdding(true)}>
              <Plus className="size-4" strokeWidth={1.75} />
              Add a child
            </Button>
          )
        }
      />
      {educators && (
        <Modal open={adding} onClose={() => setAdding(false)} title="Add a child">
          <AddChildForm
            educators={educators}
            today={dates.today}
            onCancel={() => setAdding(false)}
            onAdded={(id) => router.push(`/master-data/children/${id}`)}
          />
        </Modal>
      )}
    </>
  );
}

/** The round initials of a child or an adult (the photo comes later: docs/base-ninos-padres.md). */
export function Initials({ name, size = "md" }: { name: string; size?: "sm" | "md" | "lg" }) {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
  const cls = size === "lg" ? "size-14 text-lg" : size === "sm" ? "size-7 text-[11px]" : "size-8 text-xs";
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full bg-nq-accbg font-medium text-nq-acc ${cls}`}>
      {letters}
    </span>
  );
}

/** Only what is needed to start; then the child's file opens (people, the Registration Form). */
function AddChildForm({
  educators,
  today,
  onCancel,
  onAdded,
}: {
  educators: { value: string; label: string }[];
  today: string;
  onCancel: () => void;
  onAdded: (id: string) => void;
}) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [educatorId, setEducatorId] = useState(educators.length === 1 ? educators[0].value : "");
  const [days, setDays] = useState<string[]>([]);
  const [startsOn, setStartsOn] = useState(today);
  const { pending, error, setError, run } = useAction();

  function submit() {
    setError(null);
    run(async () => {
      const result = await addChild({ firstName, lastName, dateOfBirth, educatorId, days, startsOn });
      if (result.id) onAdded(result.id);
      return result;
    });
  }

  return (
    <div className="space-y-3.5">
      <div className="grid grid-cols-2 gap-3">
        <Field label="First name" htmlFor="c-first">
          <Input id="c-first" value={firstName} onChange={(e) => setFirstName(e.target.value)} autoFocus />
        </Field>
        <Field label="Last name" htmlFor="c-last">
          <Input id="c-last" value={lastName} onChange={(e) => setLastName(e.target.value)} />
        </Field>
      </div>
      <Field label="Date of birth" htmlFor="c-dob">
        <Input id="c-dob" type="date" value={dateOfBirth} max={today} onChange={(e) => setDateOfBirth(e.target.value)} className="w-44" />
      </Field>
      <Field label="Educator" htmlFor="c-educator">
        <select id="c-educator" value={educatorId} onChange={(e) => setEducatorId(e.target.value)} className={selectClass}>
          <option value="">Choose...</option>
          {educators.map((e) => (
            <option key={e.value} value={e.value}>
              {e.label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Days" htmlFor="c-days">
        <DaysPicker id="c-days" value={days} onChange={setDays} />
      </Field>
      <Field label="First day" htmlFor="c-start">
        <Input id="c-start" type="date" value={startsOn} onChange={(e) => setStartsOn(e.target.value)} className="w-44" />
      </Field>
      <p className="text-xs text-nq-ink3">
        Then the child&apos;s file opens, to add the people and fill in the Child Registration Form.
      </p>
      <FormError message={error} />
      <div className="flex justify-end gap-2 pt-1">
        <Button variant="outline" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button onClick={submit} disabled={pending}>
          {pending ? "Adding..." : "Add and open"}
        </Button>
      </div>
    </div>
  );
}
