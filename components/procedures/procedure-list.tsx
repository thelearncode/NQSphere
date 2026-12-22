"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Panel, Pill } from "@/components/app-shell/page-parts";
import { Segmented } from "@/components/app-shell/segmented";
import { DataList, rememberAddress, type ListColumn, type ListRow } from "@/components/list/data-list";
import { ALL_AREAS, AreaIcon, AreaTabs, areaText, sortAreas } from "@/components/procedures/area-tabs";
import { formatDate, type DateFormat } from "@/lib/date-format";
import { PrintAllProceduresButton } from "@/components/procedures/print-procedure";
import { AccessCell, AccessWindow, roleNames } from "@/components/procedures/access-window";
import type { RoleOption } from "@/lib/procedures/read";

// The list of procedures, the same for every role (docs/base-procedimientos.md): how we use the app and our own. The
// policies keep their own procedures in Policies (Irene, 09/12/2026).

export type ProcedureRow = {
  ref: string;
  id: string | null;
  appKey: string | null;
  title: string;
  area: string;
  /** "NQSphere" or the name of the service. */
  from: string;
  roles: string[];
  version: number | null;
  state: { label: string; tone: "ok" | "warn" | "bad" | "accent" | "neutral" };
  archived: boolean;
  /** A procedure waiting to be completed opens its editor. */
  toEdit: boolean;
  /** What it is about, in the words of its first lines: shown under its name. */
  intro: string;
  /** The day the last version was published (YYYY-MM-DD). */
  updated: string | null;
  /** The day it is reviewed again: only for the ones the service wrote. */
  review: string | null;
  /** The app says something different from what is published. */
  waiting: boolean;
};

export function ProcedureList({
  rows,
  roleOptions,
  manages,
  base,
  serviceId,
  dateFormat,
  timeZone,
}: {
  rows: ProcedureRow[];
  roleOptions: RoleOption[];
  manages: boolean;
  /** Where these screens live, and the service when it is NQSphere looking at it (lib/procedures/scope.ts). */
  base: string;
  serviceId?: string;
  dateFormat: DateFormat;
  timeZone: string;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [access, setAccess] = useState<ProcedureRow | null>(null);
  // Active and Archived as in Policies (Irene, 10/12/2026).
  const [view, setView] = useState<"active" | "archived">("active");
  const archived = rows.filter((r) => r.archived).length;
  const ofView = rows.filter((r) => r.archived === (view === "archived"));

  // The area tab lives in the address (?area=Care): back from a procedure, the list is as it was.
  const areas = sortAreas(ofView.map((r) => r.area));
  const asked = params.get("area");
  const [chosen, setChosen] = useState(asked ?? ALL_AREAS);
  const area = chosen === ALL_AREAS || areas.includes(chosen) ? chosen : ALL_AREAS;
  const pick = (next: string) => {
    setChosen(next);
    const q = new URLSearchParams(window.location.search);
    if (next === ALL_AREAS) q.delete("area");
    else q.set("area", next);
    const qs = q.toString();
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${qs ? `?${qs}` : ""}${window.location.hash}`);
    rememberAddress();
  };
  const tabs = [ALL_AREAS, ...areas].map((a) => {
    const of = a === ALL_AREAS ? ofView : ofView.filter((r) => r.area === a);
    return { area: a, count: of.length, waiting: manages ? of.filter((r) => r.waiting).length : 0 };
  });
  const shown = area === ALL_AREAS ? ofView : ofView.filter((r) => r.area === area);
  const written = (d: string) => formatDate(d, dateFormat, timeZone);
  const lastPublished = shown.map((r) => r.updated).filter((d): d is string => Boolean(d)).sort().pop();
  const published = shown.filter((r) => r.updated).length;

  const hasReview = shown.some((r) => r.review);
  const columns: ListColumn[] = [
    { key: "title", label: "Procedure" },
    // On a tab of one area the column says nothing new: it comes back in All.
    ...(area === ALL_AREAS ? [{ key: "area", label: "Area" }] : []),
    { key: "from", label: "Comes from" },
    ...(manages
      ? [
          { key: "who", label: "Who can see it" },
          { key: "version", label: "Version", type: "number" as const },
        ]
      : []),
    { key: "updated", label: "Updated", type: "date" as const },
    ...(hasReview ? [{ key: "review", label: "Next review", type: "date" as const }] : []),
    ...(manages ? [{ key: "state", label: "State" }] : []),
  ];

  const list: ListRow[] = shown.map((r) => {
    const names = roleNames(roleOptions, r.roles);
    return {
      id: r.ref,
      onClick: () => router.push(`${base}/${r.ref}${r.toEdit ? "/edit" : ""}`),
      cells: {
        title: {
          value: r.title,
          also: r.intro,
          show: (
            <>
              <span className="font-medium">{r.title}</span>
              {r.intro && <span className="mt-0.5 line-clamp-2 max-w-xl text-[12.5px] text-nq-ink3">{r.intro}</span>}
            </>
          ),
        },
        area: { value: r.area },
        from: { value: r.from },
        // NQSphere chooses who sees it while writing it, not from the list.
        who: { value: names, show: serviceId ? names.join(", ") || "Nobody" : <AccessCell names={names} onEdit={() => setAccess(r)} /> },
        version: { value: r.version, show: r.version ?? <span className="text-nq-ink3">—</span> },
        updated: {
          value: r.updated,
          show: r.updated ? written(r.updated) : <span className="text-nq-ink3">—</span>,
          text: r.updated ? written(r.updated) : "",
          also: r.updated ? written(r.updated) : "",
        },
        review: {
          value: r.review,
          show: r.review ? written(r.review) : <span className="text-nq-ink3">—</span>,
          text: r.review ? written(r.review) : "",
          also: r.review ? written(r.review) : "",
        },
        state: { value: r.state.label, show: <Pill tone={r.state.tone}>{r.state.label}</Pill> },
      },
    };
  });

  return (
    <>
      {/* The buttons above the frame and Active / Archived inside it, as in Policies (Irene, 10/12/2026). */}
      <div className="mb-4 flex flex-wrap justify-end gap-2">
        {area !== ALL_AREAS && <PrintAllProceduresButton serviceId={serviceId} area={area} />}
        <PrintAllProceduresButton serviceId={serviceId} />
        {manages && !serviceId && (
          <Button asChild size="sm">
            <Link href={`${base}/new`}>
              <Plus />
              New procedure
            </Link>
          </Button>
        )}
      </div>
      <AreaTabs tabs={tabs} value={area} onChange={pick} />
      <Panel className="px-0 py-0">
        {area !== ALL_AREAS && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-t-[14px] border-b border-nq-line bg-[#EEF3EA] px-5 py-4">
            <div className="flex items-center gap-3.5">
              <span className="flex size-9 items-center justify-center rounded-[10px] bg-white text-nq-ok">
                <AreaIcon area={area} className="size-5" />
              </span>
              <div>
                <h2 className="text-[17px] font-medium">{area}</h2>
                {areaText(area) && <p className="text-[13px] text-nq-ink3">{areaText(area)}</p>}
              </div>
            </div>
            <p className="text-[13px] text-nq-ink3">
              {[
                `${shown.length} ${shown.length === 1 ? "procedure" : "procedures"}`,
                ...(manages ? [`${published} published`] : []),
                ...(lastPublished ? [`last published ${written(lastPublished)}`] : []),
              ].join(" · ")}
            </p>
          </div>
        )}
        <DataList
          id="procedures"
          noun={["procedure", "procedures"]}
          empty={view === "archived" ? "Nothing archived." : "Nothing published for you yet."}
          columns={columns}
          rows={list}
          actions={
            manages && (
              <Segmented
                options={[
                  { key: "active", label: "Active" },
                  { key: "archived", label: "Archived", count: archived },
                ]}
                value={view}
                onChange={setView}
              />
            )
          }
        />
      </Panel>
      <AccessWindow target={access} options={roleOptions} onClose={() => setAccess(null)} />
    </>
  );
}
