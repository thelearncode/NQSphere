"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Panel, Pill } from "@/components/app-shell/page-parts";
import { Segmented } from "@/components/app-shell/segmented";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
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
};

export function ProcedureList({
  rows,
  roleOptions,
  manages,
  base,
  serviceId,
}: {
  rows: ProcedureRow[];
  roleOptions: RoleOption[];
  manages: boolean;
  /** Where these screens live, and the service when it is NQSphere looking at it (lib/procedures/scope.ts). */
  base: string;
  serviceId?: string;
}) {
  const router = useRouter();
  const [access, setAccess] = useState<ProcedureRow | null>(null);
  // Active and Archived as in Policies (Irene, 10/12/2026).
  const [view, setView] = useState<"active" | "archived">("active");
  const archived = rows.filter((r) => r.archived).length;
  const shown = rows.filter((r) => r.archived === (view === "archived"));

  const columns: ListColumn[] = [
    { key: "title", label: "Procedure" },
    { key: "area", label: "Area" },
    { key: "from", label: "Comes from" },
    ...(manages
      ? [
          { key: "who", label: "Who can see it" },
          { key: "version", label: "Version", type: "number" as const },
          { key: "state", label: "State" },
        ]
      : []),
  ];

  const list: ListRow[] = shown.map((r) => {
    const names = roleNames(roleOptions, r.roles);
    return {
      id: r.ref,
      onClick: () => router.push(`${base}/${r.ref}${r.toEdit ? "/edit" : ""}`),
      cells: {
        title: { value: r.title, show: <span className="font-medium">{r.title}</span> },
        area: { value: r.area },
        from: { value: r.from },
        // NQSphere chooses who sees it while writing it, not from the list.
        who: { value: names, show: serviceId ? names.join(", ") || "Nobody" : <AccessCell names={names} onEdit={() => setAccess(r)} /> },
        version: { value: r.version, show: r.version ?? <span className="text-nq-ink3">—</span> },
        state: { value: r.state.label, show: <Pill tone={r.state.tone}>{r.state.label}</Pill> },
      },
    };
  });

  return (
    <>
      {/* The buttons above the frame and Active / Archived inside it, as in Policies (Irene, 10/12/2026). */}
      <div className="mb-4 flex flex-wrap justify-end gap-2">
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
      <Panel className="px-0 py-0">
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
