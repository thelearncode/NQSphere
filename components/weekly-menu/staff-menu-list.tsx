"use client";

import { useRouter } from "next/navigation";
import { Pill } from "@/components/app-shell/page-parts";
import { DataList } from "@/components/list/data-list";

// The list of the coordinator and who manages the team (docs/base-weekly-menu.md, NQSphere 10/12/2026, mockup
// #coordinator): one row per educator and published week, and "Not published" for this week. A click on a published row
// opens it as the parents read it, like every list of the app.

export type StaffMenuRow = {
  id: string | null;
  educatorId: string;
  educatorName: string;
  weekStart: string;
  weekTitle: string;
  thisWeek: boolean;
  meals: number;
  /** The day it was last published (YYYY-MM-DD, to sort and filter), how it is shown and the full date and time. */
  publishedDay: string | null;
  publishedShow: string;
  publishedText: string;
  changes: number;
};

export function StaffMenuList({ rows }: { rows: StaffMenuRow[] }) {
  const router = useRouter();
  return (
    <DataList
      id="menus"
      noun={["menu", "menus"]}
      empty="No menus yet. They appear here when an educator publishes one."
      columns={[
        { key: "week", label: "Week", type: "date" },
        { key: "educator", label: "Educator" },
        { key: "status", label: "Status" },
        { key: "meals", label: "Meals", type: "number" },
        { key: "published", label: "Published", type: "date" },
        { key: "changes", label: "Changes in the week", type: "number" },
      ]}
      rows={rows.map((r) => ({
        id: r.id ?? `${r.educatorId}:${r.weekStart}`,
        onClick: r.id ? () => router.push(`/care/weekly-menu/${r.id}`) : undefined,
        cells: {
          week: {
            value: r.weekStart,
            also: r.weekTitle,
            text: r.weekTitle,
            show: (
              <span className="flex items-center gap-2">
                <span className="font-medium">{r.weekTitle}</span>
                {r.thisWeek && <Pill tone="accent">This week</Pill>}
              </span>
            ),
          },
          educator: { value: r.educatorName },
          status: {
            value: r.id ? "Published" : "Not published",
            show: r.id ? <Pill tone="ok">Published</Pill> : <Pill tone="bad">Not published</Pill>,
          },
          meals: { value: r.id ? r.meals : null, show: r.id ? r.meals : "—" },
          published: { value: r.publishedDay, text: r.publishedText, show: r.publishedShow || "—" },
          changes: {
            value: r.changes || null,
            show: r.changes ? <Pill tone="warn">{r.changes}</Pill> : <span className="text-nq-ink3">—</span>,
          },
        },
      }))}
    />
  );
}
