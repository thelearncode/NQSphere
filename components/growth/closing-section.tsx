"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Pill } from "@/components/app-shell/page-parts";
import { FormError } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { FormSheet, type FormSheetProps, type SheetHandle } from "@/components/forms/form-sheet";
import { Drawing } from "@/components/growth/agreement-section";
import { StartPlan } from "@/components/growth/start-plan";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
import { SignatureBox } from "@/components/signature/signature-box";
import { formatDate, type DateFormat } from "@/lib/date-format";
import { cancelClosing, signClosing, startClosing } from "@/lib/growth/closing-actions";
import { setGoalsForNextPlan } from "@/lib/growth/actions";
import type { Goal, PlanView } from "@/lib/growth/types";

// Section 6 of the plan: Closing review (docs/base-growth-plan.md, point 4; step 2). The coordinator opens it; the educator
// values the 7 areas again and writes their part, the coordinator writes theirs (the sheet, first thing here: signing saves it);
// both tick which unfinished goals go into the next plan; then the educator signs (the ticks are then fixed) and the
// coordinator signs last, and that closes the plan and opens the next one (Irene, 08/12/2026).

type Dates = { dateFormat: DateFormat; timeZone: string };

export function ClosingSection({
  plan,
  sheet,
  dateFormat,
  timeZone,
}: { plan: PlanView; sheet?: FormSheetProps } & Dates) {
  const sheetRef = useRef<SheetHandle>(null);
  const coordinator = !plan.mine && plan.canEdit;
  const { educator, coordinator: coordSign } = plan.closing;
  const unfinished = plan.goals.filter((g) => g.status === "draft" || g.status === "active");
  const closed = plan.status === "closed";
  const day = (d: string | null) => (d ? formatDate(d, dateFormat, timeZone) : null);

  return (
    <div className="space-y-4">
      {sheet && <FormSheet {...sheet} handle={sheetRef} />}

      {!plan.closingStartedOn && !closed && <StartPanel planId={plan.id} coordinator={coordinator} mine={plan.mine} />}

      {plan.closingStartedOn && (
        <>
          {unfinished.length > 0 && (
            <NextGoals planId={plan.id} goals={unfinished} canTick={!closed && !educator && plan.canEdit} />
          )}

          <div className="space-y-3 rounded-[14px] border border-nq-line bg-white px-5 py-4">
            <div className="flex flex-wrap items-center gap-2">
              <Pill tone={closed ? "ok" : "accent"}>{closed ? "Closed" : "Closing"}</Pill>
              <span className="text-[13px] text-nq-ink2">
                Opened {day(plan.closingStartedOn)}
                {closed && plan.closedOn && ` · closed ${day(plan.closedOn)}`}
              </span>
            </div>
            <div className="flex flex-wrap gap-6">
              <Drawing
                title="Educator"
                name={educator?.name ?? null}
                when={educator ? day(educator.signedAt) : null}
                image={educator?.image ?? null}
              />
              <Drawing
                title="Coordinator"
                name={coordSign?.name ?? null}
                when={coordSign ? day(coordSign.signedAt) : null}
                image={coordSign?.image ?? null}
              />
            </div>
          </div>

          {!closed && plan.mine && plan.canEdit && !educator && (
            <SignPanel
              planId={plan.id}
              sheet={sheetRef}
              title="Sign my part"
              statement={
                unfinished.length > 0
                  ? "I have written my part of the closing review, and I agree with it and with the goals that go into the next plan."
                  : "I have written my part of the closing review and I agree with it."
              }
              button="Sign my part"
              pending="Signing..."
            />
          )}
          {!closed && plan.mine && educator && (
            <p className="text-[13px] text-nq-ink2">You signed. Your coordinator signs next and closes the plan.</p>
          )}

          {!closed && coordinator && !educator && (
            <p className="text-[13px] text-nq-ink2">
              Waiting for the educator to write their part and sign. You sign after them.
            </p>
          )}
          {!closed && coordinator && educator && !coordSign && (
            <SignPanel
              planId={plan.id}
              sheet={sheetRef}
              title="Sign and close the plan"
              statement="I have written my part of the closing review and I agree with it. This closes the plan."
              button="Sign and close the plan"
              pending="Closing..."
              nextFor={plan.educatorName}
            />
          )}
          {!closed && coordinator && <CancelClosing planId={plan.id} />}
        </>
      )}

      {closed && plan.canStartNext && (
        <div className="space-y-2 rounded-[14px] border border-dashed border-nq-line2 px-5 py-4">
          <p className="font-medium">Next plan</p>
          <p className="text-[13px] text-nq-ink2">
            The goals ticked above come into the new plan, with their open actions.{" "}
            {plan.mine ? "You start with a new self-assessment." : "The educator starts with a new self-assessment."}
          </p>
          <StartPlan educators={[{ id: plan.educatorId, name: plan.educatorName }]} label="Start the next plan" />
        </div>
      )}
    </div>
  );
}

const NEXT_COLUMNS: ListColumn[] = [
  { key: "goal", label: "Goal" },
  { key: "actions", label: "Open actions", type: "number" },
  { key: "next", label: "Next plan" },
];

/** The unfinished goals, to tick the ones that go into the next plan. */
function NextGoals({ planId, goals, canTick }: { planId: string; goals: Goal[]; canTick: boolean }) {
  const { pending, error, run } = useAction();
  const rows: ListRow[] = goals.map((g) => {
    const open = g.actions.filter((a) => a.status === "todo" || a.status === "stuck").length;
    const next = g.carry ? "Goes" : "Stays here";
    return {
      id: g.id,
      cells: {
        goal: { value: g.title },
        actions: { value: open },
        next: { value: next, show: <Pill tone={g.carry ? "accent" : "neutral"}>{next}</Pill> },
      },
    };
  });
  return (
    <div className="space-y-2">
      <p className="font-medium">Goals not finished: what goes into the next plan</p>
      <p className="text-[13px] text-nq-ink2">
        {canTick
          ? "Tick the goals to keep working on. Each one takes its open actions with it. The choice is fixed when the educator signs."
          : "Each goal that goes takes its open actions with it."}
      </p>
      <DataList
        id="growth-next-goals"
        columns={NEXT_COLUMNS}
        rows={rows}
        noun={["goal", "goals"]}
        empty="No unfinished goals."
        selection={
          canTick
            ? {
                selected: new Set(goals.filter((g) => g.carry).map((g) => g.id)),
                disabled: pending ? new Set(goals.map((g) => g.id)) : undefined,
                onChange: (next) => run(() => setGoalsForNextPlan(planId, [...next])),
              }
            : undefined
        }
      />
      <FormError message={error} />
    </div>
  );
}

function StartPanel({ planId, coordinator, mine }: { planId: string; coordinator: boolean; mine: boolean }) {
  const { pending, error, run } = useAction();
  if (!coordinator) {
    return (
      <p className="text-sm text-nq-ink3">
        {mine ? "Your coordinator opens the closing review when the plan is ready to close." : "Not opened yet."}
      </p>
    );
  }
  return (
    <div className="space-y-2 rounded-[14px] border border-dashed border-nq-line2 px-5 py-4">
      <p className="font-medium">Close this plan</p>
      <p className="text-[13px] text-nq-ink2">
        The educator values the 7 quality areas again (the first rating stays next to it) and writes their part, you
        write yours, and you both sign. The plan has no fixed end: you decide when.
      </p>
      <Button type="button" disabled={pending} onClick={() => run(() => startClosing(planId))}>
        {pending ? "Opening..." : "Open the closing review"}
      </Button>
      <FormError message={error} />
    </div>
  );
}

function SignPanel({
  planId,
  sheet,
  title,
  statement,
  button,
  pending: pendingText,
  nextFor,
}: {
  planId: string;
  /** The review above: what is being written in it is saved before signing. */
  sheet: React.RefObject<SheetHandle | null>;
  title: string;
  statement: string;
  button: string;
  pending: string;
  /** The signature that closes the plan: whose next plan opens with it. */
  nextFor?: string;
}) {
  const [agreed, setAgreed] = useState(false);
  const [openNext, setOpenNext] = useState(true);
  const [signature, setSignature] = useState<string | null>(null);
  const { pending, error, run } = useAction();
  return (
    <div className="space-y-3 rounded-[14px] border border-dashed border-nq-line2 px-5 py-4">
      <p className="font-medium">{title}</p>
      <p className="text-[13px] text-nq-ink2">
        Signing saves what you wrote above. You can&apos;t change it after you sign.
      </p>
      <label className="flex cursor-pointer items-start gap-2.5 text-sm">
        <input
          type="checkbox"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
          className="mt-0.5 size-4 shrink-0 cursor-pointer accent-nq-acc"
        />
        <span>{statement}</span>
      </label>
      <SignatureBox onChange={setSignature} disabled={pending} />
      {nextFor && (
        <label className="flex cursor-pointer items-start gap-2.5 text-sm">
          <input
            type="checkbox"
            checked={openNext}
            onChange={(e) => setOpenNext(e.target.checked)}
            className="mt-0.5 size-4 shrink-0 cursor-pointer accent-nq-acc"
          />
          <span>
            Open the next plan
            <span className="block text-xs text-nq-ink3">Untick it only if {nextFor} is leaving.</span>
          </span>
        </label>
      )}
      <FormError message={error} />
      <Button
        type="button"
        disabled={pending || !agreed || !signature}
        onClick={() =>
          run(async () => {
            const saved = await sheet.current?.saveIfEditing();
            if (saved && saved.error !== undefined) return saved;
            return signClosing(planId, signature, Boolean(nextFor) && openNext);
          })
        }
      >
        {pending ? pendingText : button}
      </Button>
    </div>
  );
}

function CancelClosing({ planId }: { planId: string }) {
  const { pending, error, run } = useAction();
  return (
    <div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={pending}
        onClick={() => run(() => cancelClosing(planId))}
      >
        Cancel the closing review
      </Button>
      <p className="mt-1 text-xs text-nq-ink3">
        If you opened it too soon. What you both wrote is kept; a signature already given is removed.
      </p>
      <FormError message={error} />
    </div>
  );
}
