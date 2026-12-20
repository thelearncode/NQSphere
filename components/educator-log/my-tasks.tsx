"use client";

import { useState } from "react";
import { Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
import { Pill } from "@/components/app-shell/page-parts";
import { Thumbs } from "@/components/educator-log/thumbs";
import { TaskDoneDialog } from "@/components/educator-log/task-done-dialog";

export type MyTaskRow = {
  id: string;
  title: string;
  details: string;
  setBy: string;
  due: string | null;
  dueText: string;
  late: boolean;
  evidence: "none" | "optional" | "required";
  done: boolean;
  doneText: string;
  /** What she wrote when she closed it. */
  outcome: string;
  photos: { url: string; name: string; type: string }[];
};

const COLUMNS: ListColumn[] = [
  { key: "what", label: "What" },
  { key: "by", label: "Set by" },
  { key: "due", label: "By", type: "date", className: "w-28 whitespace-nowrap" },
  { key: "state", label: "State" },
  { key: "actions", label: "" },
];

/**
 * To dos a coordinator set for me (docs/base-notas-educadora.md). I mark them done myself; when she asked for a photo
 * as evidence, "Mark as done" opens a window to add it, and with "Photo required" it can't be finished without one.
 */
export function MyTasks({ rows, serviceId }: { rows: MyTaskRow[]; serviceId: string }) {
  const [current, setCurrent] = useState<MyTaskRow | null>(null);
  const list: ListRow[] = rows.map((r) => ({
    id: r.id,
    className: r.done ? "opacity-70" : undefined,
    cells: {
      what: {
        value: r.title,
        also: r.details,
        text: [r.title, r.details].filter(Boolean).join(" · "),
        show: (
          <div className="max-w-[460px]">
            <p className="font-medium">{r.title}</p>
            {r.details && <p className="mt-0.5 whitespace-pre-line text-[13px] text-nq-ink2">{r.details}</p>}
            {r.evidence !== "none" && !r.done && (
              <p className="mt-1 flex items-center gap-1 text-xs text-nq-ink2">
                <Camera className="size-3.5" strokeWidth={1.75} />
                {r.evidence === "required" ? "Photo required" : "Photo optional"}
              </p>
            )}
            {r.outcome && <p className="mt-0.5 whitespace-pre-line text-[13px] text-nq-ink2">Outcome: {r.outcome}</p>}
            <Thumbs files={r.photos} />
          </div>
        ),
      },
      by: { value: r.setBy },
      due: { value: r.due, show: r.dueText || "—", text: r.dueText },
      state: {
        value: r.done ? "Done" : r.late ? "Overdue" : "Open",
        show: <Pill tone={r.done ? "ok" : r.late ? "bad" : "warn"}>{r.done ? r.doneText : r.late ? "Overdue" : "Open"}</Pill>,
      },
      actions: {
        show: r.done ? null : (
          <Button type="button" size="sm" onClick={() => setCurrent(r)}>
            Done
          </Button>
        ),
      },
    },
  }));

  return (
    <>
      <DataList id="my-to-dos" columns={COLUMNS} rows={list} noun={["to do", "to dos"]} empty="Nothing set for you right now." />
      {current && <TaskDoneDialog open onClose={() => setCurrent(null)} serviceId={serviceId} task={{ id: current.id, title: current.title, evidence: current.evidence, setBy: current.setBy }} />}
    </>
  );
}
