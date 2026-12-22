"use client";

import { Panel } from "@/components/app-shell/page-parts";
import { FormError, selectClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
import { setDuty } from "@/lib/team/actions";
import { DUTIES } from "@/lib/team/duty-types";

const COLUMNS: ListColumn[] = [
  { key: "work", label: "Kind of work" },
  { key: "what", label: "What it covers" },
  { key: "receives", label: "Receives its notices" },
];

/**
 * "Responsible for", in the file of a coordinator (Irene, 21/12/2026): for each kind of work, whether the notices of "this
 * has to be done" reach her To do. It applies to all her educators. Yes by default. In Follow-up she still sees everything
 * of her educators, and she can still open and approve (docs/base-the-team.md).
 */
export function CoordinatorDuties({ personId, off, canManage }: { personId: string; off: string[]; canManage: boolean }) {
  const { pending, error, run } = useAction();
  const rows: ListRow[] = DUTIES.map((d) => {
    const yes = !off.includes(d.key);
    return {
      id: d.key,
      cells: {
        work: { value: d.label },
        what: { value: d.what },
        receives: {
          value: yes ? "Yes" : "No",
          show: canManage ? (
            <select
              aria-label={`${d.label}: receives its notices`}
              className={`${selectClass} w-28`}
              value={yes ? "yes" : "no"}
              disabled={pending}
              onChange={(e) => run(() => setDuty(personId, d.key, e.target.value === "yes"))}
            >
              <option value="yes">Yes</option>
              <option value="no">No</option>
            </select>
          ) : (
            <span className={yes ? undefined : "text-nq-ink3"}>{yes ? "Yes" : "No"}</span>
          ),
        },
      },
    };
  });
  return (
    <Panel className="space-y-3">
      <DataList id="duties" columns={COLUMNS} rows={rows} empty="Nothing to show." noun={["kind of work", "kinds of work"]} search={false} />
      <FormError message={error} />
    </Panel>
  );
}
