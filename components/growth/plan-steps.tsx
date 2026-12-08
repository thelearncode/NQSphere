import { Check } from "lucide-react";
import { formatDate, type DateFormat } from "@/lib/date-format";
import { AGREEMENT_STATUS_LABEL, type PlanView } from "@/lib/growth/types";
import { checkInStatus, type CheckIn } from "@/lib/growth/checkins";
import type { FeedbackRound, SharedFeedback } from "@/lib/growth/feedback";
import type { Flow, StepKey } from "@/lib/growth/flow";
import { stepsOn } from "@/lib/growth/flow";

// The row of boxes at the top of the plan (docs/base-growth-plan.md, point 1; Irene, 06/12/2026: "la fila de cajas de pasos
// de siempre como progreso"): one box per step that is on, with where it stands. Each box goes to its section. The names and
// the order are the ones of the flow of the service.

type State = "done" | "now" | "todo";
export type StepBox = { key: StepKey; id: string; name: string; state: State; note: string };

/** The id of the section of a step in the page (the boxes and the index point to it). */
export const sectionId = (key: StepKey) => key.replace("_", "-");

export function planSteps(input: {
  plan: PlanView;
  flow: Flow;
  checkIns: CheckIn[];
  rounds: FeedbackRound[];
  shared: SharedFeedback[];
  today: string;
  dateFormat: DateFormat;
  timeZone: string;
  coordinatorName: string;
  built: StepKey[];
}): StepBox[] {
  const { plan, flow, checkIns, rounds, shared, today, dateFormat, timeZone } = input;
  const on = (d: string) => formatDate(d, dateFormat, timeZone);
  const closed = plan.status === "closed";
  const latest = plan.agreements[plan.agreements.length - 1];
  const status = checkInStatus({ months: flow.checkInMonths, agreedOn: plan.agreedOn, checkIns, today });
  const held = checkIns.filter((c) => c.held).length;
  const openRound = rounds.find((r) => r.status === "open");
  // Done once the coordinator has shared any answer with the educator (Irene, 07/12/2026: answers are shared one by one).
  const sharedAt =
    rounds
      .flatMap((r) => r.requests.map((q) => q.sharedAt))
      .filter((d): d is string => d !== null)
      .sort()[0] ??
    shared.map((x) => x.sharedAt).sort()[0] ??
    null;

  const info: Record<StepKey, { done: boolean; note: string }> = {
    self_assessment: { done: plan.selfDone, note: plan.selfDone ? "Done" : "Not done yet" },
    goals: {
      done: plan.goalsTotal > 0 && plan.agreedOn !== null,
      note: plan.goalsTotal === 0 ? "No goals yet" : `${plan.goalsTotal} ${plan.goalsTotal === 1 ? "goal" : "goals"}`,
    },
    agreement: {
      done: plan.agreedOn !== null && !plan.goalsChangedSinceAgreement,
      note:
        plan.goalsChangedSinceAgreement && plan.agreedOn
          ? "Goals changed: agree again"
          : plan.agreedOn
            ? `Both agreed ${on(plan.agreedOn)}`
            : latest
              ? AGREEMENT_STATUS_LABEL[latest.status].label
              : "Not sent yet",
    },
    check_ins: {
      done: closed,
      note:
        status.state === "not_agreed"
          ? "Start once agreed"
          : `${held} done${status.dueOn ? ` · next ${on(status.dueOn)}` : ""}`,
    },
    family_feedback: {
      done: sharedAt !== null,
      note: sharedAt
        ? `Shared ${on(sharedAt)}`
        : openRound
          ? `Open until ${on(openRound.closesOn)}`
          : rounds.length > 0
            ? "Closed, nothing shared yet"
            : "Not asked yet",
    },
    closing: {
      done: closed,
      note:
        closed && plan.closedOn
          ? `Closed ${on(plan.closedOn)}`
          : plan.closingStartedOn
            ? "In progress"
            : plan.mine
              ? `When ${input.coordinatorName || "your coordinator"} opens it`
              : "When you open it",
    },
  };

  const steps = stepsOn(flow).filter((s) => input.built.includes(s.key));
  // "Now": the closing review once it is open; otherwise the first step not finished (the check-ins go on until the plan closes).
  const now = plan.closingStartedOn && !closed ? "closing" : steps.find((s) => !info[s.key].done)?.key;
  return steps.map((s) => ({
    key: s.key,
    id: sectionId(s.key),
    name: s.name,
    state: info[s.key].done ? "done" : s.key === now ? "now" : "todo",
    note: info[s.key].note,
  }));
}

export function PlanSteps({ steps }: { steps: StepBox[] }) {
  return (
    <div className="grid gap-2.5 [grid-template-columns:repeat(auto-fit,minmax(150px,1fr))]">
      {steps.map((s, i) => (
        <a
          key={s.key}
          href={`#${s.id}`}
          className={`rounded-xl border bg-white px-3.5 py-3 hover:bg-nq-hover ${
            s.state === "now" ? "border-nq-acc ring-1 ring-nq-acc" : "border-nq-line"
          }`}
        >
          <span className="flex items-center gap-2 text-sm font-medium">
            <span
              className={`flex size-[18px] shrink-0 items-center justify-center rounded-full text-[11px] text-white ${
                s.state === "done" ? "bg-nq-ok" : s.state === "now" ? "bg-nq-acc" : "bg-nq-line2"
              }`}
            >
              {s.state === "done" ? <Check className="size-3" strokeWidth={3} /> : i + 1}
            </span>
            <span className="truncate">{s.name}</span>
          </span>
          <span className="mt-1 block text-xs text-nq-ink2">{s.note}</span>
        </a>
      ))}
    </div>
  );
}
