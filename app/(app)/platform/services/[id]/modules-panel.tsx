"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Pill } from "@/components/app-shell/page-parts";
import { DataList } from "@/components/list/data-list";
import { FormError, selectClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { addModule, endModule } from "../actions";

export type ContractRow = {
  id: number;
  moduleCode: string;
  moduleName: string;
  /** The blocks of the menu the module opens (lib/auth/catalogue.ts, opensByModule). */
  opens: string[];
  mandatory: boolean;
  startsOn: string;
  endsOn: string | null;
  state: "active" | "future" | "ended";
};

const STATE = {
  active: { label: "In force", tone: "ok" },
  future: { label: "Starts later", tone: "accent" },
  ended: { label: "Ended", tone: "neutral" },
} as const;

const show = (date: string) => {
  const [y, m, d] = date.split("-");
  return `${d}/${m}/${y}`;
};

/**
 * The modules the service has contracted, with their dates. A code of a module only counts on the days the module is
 * in force (public.user_authorizations).
 */
export function ModulesPanel({
  serviceId,
  rows,
  modules,
  today,
}: {
  serviceId: string;
  rows: ContractRow[];
  modules: { value: string; label: string }[];
  today: string;
}) {
  const [moduleCode, setModuleCode] = useState("");
  const [startsOn, setStartsOn] = useState(today);
  const add = useAction();
  const end = useAction();

  const inForce = new Set(rows.filter((r) => r.state !== "ended").map((r) => r.moduleCode));
  const available = modules.filter((m) => !inForce.has(m.value));

  return (
    <div>
      <DataList
        id="modules"
        noun={["module", "modules"]}
        empty="No modules yet."
        actions={
          available.length > 0 && (
            <>
              <select
                value={moduleCode}
                onChange={(e) => setModuleCode(e.target.value)}
                aria-label="Module to add"
                className={`${selectClass} w-56`}
              >
                <option value="">Add a module...</option>
                {available.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
              <label className="flex items-center gap-2 text-[13px] text-nq-ink2">
                from
                <Input type="date" value={startsOn} onChange={(e) => setStartsOn(e.target.value)} className="w-40 bg-white" />
              </label>
              <Button
                type="button"
                variant="outline"
                disabled={!moduleCode || add.pending}
                onClick={() => add.run(() => addModule(serviceId, moduleCode, startsOn), () => setModuleCode(""))}
              >
                {add.pending ? "Adding..." : "Add"}
              </Button>
            </>
          )
        }
        columns={[
          { key: "module", label: "Module" },
          { key: "opens", label: "Opens" },
          { key: "from", label: "From", type: "date" },
          { key: "until", label: "Until", type: "date" },
          { key: "state", label: "Status" },
          { key: "stop", label: "", align: "right" },
        ]}
        rows={rows.map((r) => ({
          id: String(r.id),
          cells: {
            module: { value: r.moduleName, show: <span className="font-medium">{r.moduleName}</span> },
            opens: {
              value: r.opens.join(", "),
              show: <span className="text-[13px] text-nq-ink2">{r.opens.length ? r.opens.join(", ") : "-"}</span>,
            },
            from: { value: r.startsOn, also: show(r.startsOn), show: <span className="tabular-nums">{show(r.startsOn)}</span> },
            until: {
              value: r.endsOn,
              also: r.endsOn ? show(r.endsOn) : "",
              show: <span className="tabular-nums text-nq-ink2">{r.endsOn ? show(r.endsOn) : "-"}</span>,
            },
            state: { value: STATE[r.state].label, show: <Pill tone={STATE[r.state].tone}>{STATE[r.state].label}</Pill> },
            stop: {
              show:
                r.state === "ended" ? null : r.mandatory ? (
                  <span className="text-xs text-nq-ink3">Every service has it</span>
                ) : (
                  <button
                    type="button"
                    disabled={end.pending}
                    onClick={() => {
                      if (!window.confirm(`Stop ${r.moduleName} from today? Its screens disappear for this service.`)) return;
                      end.run(() => endModule(r.id));
                    }}
                    className="text-xs text-nq-bad hover:underline disabled:opacity-50"
                  >
                    Stop
                  </button>
                ),
            },
          },
        }))}
      />
      <div className="mt-2 empty:hidden">
        <FormError message={add.error ?? end.error} />
      </div>
    </div>
  );
}
