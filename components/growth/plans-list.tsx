"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Pill } from "@/components/app-shell/page-parts";
import { Segmented } from "@/components/app-shell/segmented";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
import { formatDate, type DateFormat } from "@/lib/date-format";
import type { Plan } from "@/lib/growth/types";

// The list of Growth Plans of the coordinator: the common list of the app (components/list/data-list.tsx;
// docs/base-listas.md). A click opens the plan. It shows the open plans; the closed ones are one click away (Irene,
// 08/12/2026). Which view goes in the address, so back from a plan the list is as it was.

const COLUMNS: ListColumn[] = [
  { key: "educator", label: "Educator" },
  { key: "coordinator", label: "Coordinator" },
  { key: "started", label: "Started", type: "date" },
  { key: "self", label: "Self-assessment" },
  { key: "goals", label: "Goals" },
];

/** The last column: when it was last touched, or when it was closed. */
const lastColumn = (closed: boolean): ListColumn =>
  closed ? { key: "closed", label: "Closed", type: "date" } : { key: "updated", label: "Last change", type: "date" };

export function PlansList({
  plans,
  dateFormat,
  timeZone,
  actions,
  selfAssessmentOn,
}: {
  plans: Plan[];
  dateFormat: DateFormat;
  timeZone: string;
  actions?: React.ReactNode;
  /** The flow of the service has the self-assessment (lib/growth/flow.ts); without it the column is left out. */
  selfAssessmentOn: boolean;
}) {
  const router = useRouter();
  const closed = useSearchParams().get("show") === "closed";
  const closedCount = plans.filter((p) => p.status !== "open").length;
  function show(view: "open" | "closed") {
    const url = new URL(window.location.href);
    if (view === "closed") url.searchParams.set("show", "closed");
    else url.searchParams.delete("show");
    window.history.replaceState(window.history.state, "", url.toString());
  }
  const rows: ListRow[] = plans
    .filter((p) => (p.status !== "open") === closed)
    .map((p) => {
      const self = p.selfDone ? "Done" : "Not started";
      const goals = p.goalsTotal === 0 ? "No goals" : `${p.goalsAchieved} of ${p.goalsTotal} achieved`;
      const coordinators = p.coordinators.map((c) => c.name);
      return {
        id: p.id,
        onClick: () => router.push(`/people/growth-plans/${p.id}`),
        cells: {
          educator: {
            value: p.educatorName,
            show: <span className="font-medium">{p.educatorName}</span>,
          },
          coordinator: {
            value: coordinators.length ? coordinators : ["None"],
            show: coordinators.join(", ") || <span className="text-nq-ink3">None</span>,
          },
          started: {
            value: p.startedOn,
            show: formatDate(p.startedOn, dateFormat, timeZone),
          },
          self: {
            value: self,
            show: <Pill tone={p.selfDone ? "ok" : "warn"}>{self}</Pill>,
          },
          goals: { value: goals },
          closed: {
            value: p.closedOn ?? "",
            show: p.closedOn ? formatDate(p.closedOn, dateFormat, timeZone) : "",
          },
          updated: {
            value: p.updatedAt.slice(0, 10),
            show: formatDate(p.updatedAt, dateFormat, timeZone),
          },
        },
      };
    });
  return (
    <DataList
      id="growth-plans"
      columns={[...COLUMNS.filter((c) => selfAssessmentOn || c.key !== "self"), lastColumn(closed)]}
      rows={rows}
      noun={closed ? ["closed plan", "closed plans"] : ["open plan", "open plans"]}
      empty={closed ? "No closed plans yet." : "No open Growth Plans. Start one for an educator you coordinate."}
      actions={
        <>
          <Segmented
            options={[
              { key: "open", label: "Open" },
              { key: "closed", label: "Closed", count: closedCount },
            ]}
            value={closed ? "closed" : "open"}
            onChange={show}
          />
          {actions}
        </>
      }
    />
  );
}
