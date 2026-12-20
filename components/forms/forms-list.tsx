"use client";

import { useState } from "react";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
import { Segmented } from "@/components/app-shell/segmented";

// The list of Forms (Master Data and Platform) with the view Active / Archived of the other lists (policies, documents;
// Irene, 20/12/2026): an archived template is not offered in New plan, and from here it is restored. The forms of the
// app are never archived, so they are always in Active.

export type FormsRow = ListRow & { archived?: boolean };

export function FormsList({
  id,
  columns,
  rows,
  actions,
}: {
  id: string;
  columns: ListColumn[];
  rows: FormsRow[];
  /** The buttons next to the selector (New template, Publish all...). */
  actions?: React.ReactNode;
}) {
  const [view, setView] = useState<"active" | "archived">("active");
  const archived = rows.filter((r) => r.archived).length;
  const shown = rows.filter((r) => Boolean(r.archived) === (view === "archived")).map(({ id: rowId, cells, onClick, className }): ListRow => ({ id: rowId, cells, onClick, className }));
  return (
    <DataList
      id={id}
      noun={view === "archived" ? ["archived template", "archived templates"] : ["form", "forms"]}
      empty={view === "archived" ? "Nothing archived." : "No forms yet."}
      columns={columns}
      rows={shown}
      actions={
        <>
          <Segmented
            options={[
              { key: "active", label: "Active" },
              { key: "archived", label: "Archived", count: archived },
            ]}
            value={view}
            onChange={setView}
          />
          {actions}
        </>
      }
    />
  );
}
