"use client";

import { Fragment, useState } from "react";
import { AlertTriangle, ArrowRight, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { sameRules, stepsOf, type PlanRules, type SignFlags, type Step } from "@/lib/care-plans/rules";
import { savePlanRules } from "@/lib/care-plans/rules-actions";
import type { PlanSigner } from "@/lib/forms/types";
import { Panel, Pill } from "@/components/app-shell/page-parts";
import { useAction } from "@/components/app-shell/use-action";
import { DataList } from "@/components/list/data-list";
import { Button } from "@/components/ui/button";

// Master Data -> Plan rules (docs/base-reglas-planes.md; boceto nqsphere-plan-rules.html; Irene, 19/12/2026: boceto aprobado).
// "Coordinator approves first": what the educator writes goes to the coordinator before the signatures.

export type RulesRow = {
  key: string;
  label: string;
  standard: PlanRules;
  current: PlanRules;
  /** Parent Requirements: Parent and Educator always sign (the one who writes it signs when sending it). */
  fixed: boolean;
  acknowledgement: boolean;
  /** The family never gets this document. */
  noParent: boolean;
  design: PlanSigner[];
};

const STEP_TONE: Record<Step["tone"], string> = {
  plain: "border-nq-line2 bg-white",
  approve: "border-[#B5D4F4] bg-nq-accbg text-nq-acc",
  sign: "border-nq-line2 bg-[#F7F6F2]",
  done: "border-[#C5DDA6] bg-nq-okbg text-nq-ok",
};

function Flow({ steps, none }: { steps: Step[] | null; none: string }) {
  if (!steps) {
    return (
      <div className="my-1.5">
        <span className="rounded-lg border border-nq-line2 bg-white px-2.5 py-1 text-[12.5px]">{none}</span>
      </div>
    );
  }
  return (
    <div className="my-1.5 flex flex-wrap items-center gap-1.5">
      {steps.map((s, i) => (
        <Fragment key={i}>
          {i > 0 && <ArrowRight className="size-3.5 text-nq-ink3" strokeWidth={1.75} />}
          <span className={cn("rounded-lg border px-2.5 py-1 text-[12.5px]", STEP_TONE[s.tone])}>{s.text}</span>
        </Fragment>
      ))}
    </div>
  );
}

export function PlanRulesScreen({ rows }: { rows: RulesRow[] }) {
  const [rules, setRules] = useState<Record<string, PlanRules>>(() => Object.fromEntries(rows.map((r) => [r.key, r.current])));
  const [selected, setSelected] = useState(rows[0]?.key ?? "");
  const [saved, setSaved] = useState<string | null>(null);
  const { pending, error, run } = useAction();

  const change = (key: string, next: { educatorStarts?: boolean; needsApproval?: boolean; sign?: Partial<SignFlags> }) => {
    setSaved(null);
    setRules((all) => {
      const old = all[key];
      const merged = { ...old, ...next, sign: { ...old.sign, ...next.sign } };
      // Approval is for what the educator writes: if she can't start it, there is nothing to approve.
      return { ...all, [key]: { ...merged, needsApproval: merged.educatorStarts && merged.needsApproval } };
    });
  };
  const differs = (r: RulesRow) => !sameRules(rules[r.key], r.standard);
  const changedCount = rows.filter(differs).length;

  const box = (r: RulesRow, who: keyof SignFlags) => {
    // Court Order: the family never gets it (Irene, 22/12/2026).
    const never = r.noParent && who === "parent";
    const locked = never || (r.fixed && who !== "service");
    return (
      <input
        type="checkbox"
        aria-label={`${r.label}: ${who} signs`}
        checked={never ? false : locked ? true : rules[r.key].sign[who]}
        disabled={locked}
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => change(r.key, { sign: { ...rules[r.key].sign, [who]: e.target.checked } })}
        className="size-4 cursor-pointer accent-nq-acc disabled:cursor-not-allowed disabled:opacity-50"
      />
    );
  };

  const current = rows.find((r) => r.key === selected) ?? rows[0];
  const cur = current ? rules[current.key] : null;
  const shape = current ? { acknowledgement: current.acknowledgement, design: current.design } : null;
  const warnings: string[] = [];
  if (current && cur) {
    if (!cur.sign.parent && !current.noParent) warnings.push("The family will not sign this document.");
    if (!cur.sign.parent && !cur.sign.educator && !cur.sign.service) warnings.push("Somebody has to sign it: tick at least one.");
  }
  const nobodySigns = rows.some((r) => !rules[r.key].sign.parent && !rules[r.key].sign.educator && !rules[r.key].sign.service);

  return (
    <>
      <div className="mb-3 flex items-center gap-3">
        <span className="text-[13px] text-nq-ink3">
          {changedCount > 0 ? `${changedCount} of ${rows.length} documents differ from the standard rules` : "Every document follows the standard rules"}
        </span>
        <Button
          variant="outline"
          size="sm"
          className="ml-auto"
          onClick={() => {
            setSaved(null);
            setRules(Object.fromEntries(rows.map((r) => [r.key, r.standard])));
          }}
        >
          <RotateCcw className="size-4" strokeWidth={1.75} />
          Back to the standard rules
        </Button>
      </div>

      <DataList
        id="plan-rules"
        noun={["document", "documents"]}
        empty="No documents."
        search={false}
        columns={[
          { key: "document", label: "Document" },
          { key: "start", label: "Who can start it" },
          { key: "approval", label: "Coordinator approves first", align: "left" },
          { key: "parent", label: "Parent signs", align: "left" },
          { key: "educator", label: "Educator signs", align: "left" },
          { key: "service", label: "Coordinator signs", align: "left" },
          { key: "short", label: "In short" },
        ]}
        rows={rows.map((r) => {
          const c = rules[r.key];
          const n = Number(c.sign.parent) + Number(c.sign.educator) + Number(c.sign.service);
          const short = `${c.educatorStarts ? "Educator or coordinator" : "Coordinator only"}${c.needsApproval ? ", approved first" : ""}, ${n} signature${n === 1 ? "" : "s"}`;
          const canApprove = c.educatorStarts && !r.acknowledgement;
          return {
            id: r.key,
            className: r.key === selected ? "bg-nq-accbg/40" : undefined,
            onClick: () => setSelected(r.key),
            cells: {
              document: {
                value: r.label,
                show: (
                  <span className="font-medium">
                    {r.label} {differs(r) && <Pill tone="warn">Changed</Pill>}
                  </span>
                ),
              },
              start: {
                value: c.educatorStarts ? "Educator or coordinator" : "Coordinator only",
                show: (
                  <select
                    aria-label={`${r.label}: who can start it`}
                    value={c.educatorStarts ? "1" : "0"}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => change(r.key, { educatorStarts: e.target.value === "1" })}
                    className="rounded-lg border border-nq-line2 bg-white px-2 py-1.5 text-[13px]"
                  >
                    <option value="0">Coordinator only</option>
                    <option value="1">Educator or coordinator</option>
                  </select>
                ),
              },
              approval: {
                value: c.needsApproval ? "Yes" : "No",
                show: (
                  <input
                    type="checkbox"
                    aria-label={`${r.label}: the coordinator approves what the educator writes`}
                    checked={c.needsApproval}
                    disabled={!canApprove}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => change(r.key, { needsApproval: e.target.checked })}
                    className="size-4 cursor-pointer accent-nq-acc disabled:cursor-not-allowed disabled:opacity-50"
                  />
                ),
              },
              parent: { value: c.sign.parent || r.fixed ? "Yes" : "No", show: box(r, "parent") },
              educator: { value: c.sign.educator || r.fixed ? "Yes" : "No", show: box(r, "educator") },
              service: { value: c.sign.service ? "Yes" : "No", show: box(r, "service") },
              short: { value: short, show: <span className="text-nq-ink2">{short}</span> },
            },
          };
        })}
      />
      <p className="mt-2 text-xs text-nq-ink3">
        The coordinator and the Service Admin can always start a document. Where the educator can&apos;t, she asks the coordinator, and she only reads and signs the plan: she does not change it.
        &quot;Coordinator approves first&quot; is for what the educator writes: it goes to the coordinator before the signatures. If the
        coordinator also signs, she approves and signs in one step, and hers is the first signature. &quot;Coordinator signs&quot; is the
        signature of the service. Parent Requirements has its own sheet: whoever writes it signs when sending it, so Parent and Educator
        always sign and it has no approval.
      </p>

      {current && cur && shape && (
        <Panel className="mt-4">
          <p className="mb-1 font-medium">What happens with {current.label}</p>
          <div className="grid gap-x-8 gap-y-2 md:grid-cols-2">
            <div>
              <p className="text-xs text-nq-ink3">If the educator starts it</p>
              <Flow steps={stepsOf(shape, cur, "educator")} none="The educator can't start it: she asks the coordinator" />
            </div>
            <div>
              <p className="text-xs text-nq-ink3">If the coordinator starts it (always possible)</p>
              <Flow steps={stepsOf(shape, cur, "coordinator")} none="" />
            </div>
          </div>
          {warnings.map((w) => (
            <p key={w} className="mt-2 flex items-start gap-2 rounded-[9px] bg-nq-warnbg px-3 py-2 text-[12.5px] text-nq-warn">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.75} />
              {w}
            </p>
          ))}
        </Panel>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button
          disabled={pending || nobodySigns}
          onClick={() =>
            run(
              () =>
                savePlanRules(
                  rows.map((r) => ({ kind: r.key, educatorStarts: rules[r.key].educatorStarts, needsApproval: rules[r.key].needsApproval, sign: rules[r.key].sign })),
                ),
              (message) => setSaved(message),
            )
          }
        >
          {pending ? "Saving..." : "Save"}
        </Button>
        {saved && <span className="rounded-[9px] bg-nq-okbg px-3 py-1.5 text-[12.5px] text-nq-ok">{saved}</span>}
        {error && <span className="rounded-[9px] bg-nq-badbg px-3 py-1.5 text-[12.5px] text-nq-bad">{error}</span>}
        <span className="text-xs text-nq-ink3">Plans already started keep their rules. A new version of a plan takes the rules of that day.</span>
      </div>
    </>
  );
}
