"use client";

import { useState } from "react";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Panel, Pill } from "@/components/app-shell/page-parts";
import { Segmented } from "@/components/app-shell/segmented";
import { FormError } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
import { deleteAction, setActionDone } from "@/lib/meetings/actions";
import type { ActionRow } from "@/lib/meetings/action-rows";

// What someone said they would do. The same list for the whole service (the Actions tab), for one decision and for
// "My actions" of someone without the menu (docs/base-reuniones.md).

export function ActionList({
  id,
  rows,
  manages,
  show = { who: true, from: true },
}: {
  /** Names the list in the address. */
  id: string;
  rows: ActionRow[];
  /** May delete them. */
  manages: boolean;
  show?: { who: boolean; from: boolean };
}) {
  const [view, setView] = useState<"open" | "done">("open");
  const [sure, setSure] = useState<string | null>(null);
  const { pending, error, run } = useAction();
  const done = rows.filter((r) => r.done).length;

  const columns: ListColumn[] = [
    { key: "done", label: "Done", className: "w-20" },
    { key: "title", label: "Action" },
    ...(show.who ? [{ key: "who", label: "Who" }] : []),
    { key: "due", label: "Due", type: "date" as const },
    ...(show.from ? [{ key: "from", label: "Comes from" }] : []),
    ...(manages ? [{ key: "remove", label: "", align: "right" as const }] : []),
  ];

  const list: ListRow[] = rows
    .filter((r) => r.done === (view === "done"))
    .map((r) => ({
      id: r.id,
      cells: {
        done: {
          value: r.done ? "Done" : "Open",
          show: (
            <input
              type="checkbox"
              className="size-4"
              aria-label={`Done: ${r.title}`}
              checked={r.done}
              disabled={pending}
              onChange={(e) => run(() => setActionDone(r.id, e.target.checked))}
            />
          ),
        },
        title: {
          value: r.title,
          show: (
            <>
              <p className="font-medium">{r.title}</p>
              {r.doneText && <p className="text-xs text-nq-ink3">{r.doneText}</p>}
            </>
          ),
        },
        who: { value: r.who },
        due: {
          value: r.due,
          show: r.due ? (
            !r.done && r.late ? (
              <Pill tone={r.late === "over" ? "bad" : "warn"}>{r.dueText}</Pill>
            ) : (
              r.dueText
            )
          ) : (
            <span className="text-nq-ink3">—</span>
          ),
        },
        from: {
          value: r.from?.label ?? "",
          show: r.from ? (
            <Link href={r.from.href} className="text-nq-acc hover:underline">
              {r.from.label}
            </Link>
          ) : (
            <span className="text-nq-ink3">—</span>
          ),
        },
        remove: {
          show:
            sure === r.id ? (
              <Button size="sm" variant="destructive" disabled={pending} onClick={() => run(() => deleteAction(r.id), () => setSure(null))}>
                Yes, delete
              </Button>
            ) : (
              <Button size="sm" variant="ghost" aria-label={`Delete ${r.title}`} onClick={() => setSure(r.id)}>
                <Trash2 />
              </Button>
            ),
        },
      },
    }));

  return (
    <>
      <FormError message={error} />
      <Panel className="px-0 py-0">
        <DataList
          id={id}
          noun={["action", "actions"]}
          empty={view === "done" ? "Nothing done yet." : "Nothing waiting."}
          columns={columns}
          rows={list}
          actions={
            <Segmented
              options={[
                { key: "open", label: "Open", count: rows.length - done },
                { key: "done", label: "Done", count: done },
              ]}
              value={view}
              onChange={setView}
            />
          }
        />
      </Panel>
    </>
  );
}
