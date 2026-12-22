import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth, timeZoneOf, type CurrentUser } from "@/lib/auth/current-user";
import { todayIn } from "@/lib/time-zones";
import { formatDate } from "@/lib/date-format";
import { readLastRatings, readPlan } from "@/lib/growth/read";
import { readCheckIns } from "@/lib/growth/checkin-read";
import {
  readFamilyContacts,
  readFamilyTemplates,
  readMyMessage,
  readRounds,
  readShared,
} from "@/lib/growth/feedback-read";
import { EXAMPLE_SETS, flatten, type QuestionSet } from "@/lib/growth/family-questions";
import { effectiveForm } from "@/lib/forms/read";
import { BASE_MESSAGE, CLOSES_IN_DAYS } from "@/lib/growth/feedback";
import { addDays } from "@/lib/calendar/days";
import { readFlowOf } from "@/lib/growth/flow-read";
import { stepOf, stepsOn, type StepKey } from "@/lib/growth/flow";
import { readRecord } from "@/lib/forms/records";
import { Pill } from "@/components/app-shell/page-parts";
import { FormSheet } from "@/components/forms/form-sheet";
import { sheetProps } from "@/components/forms/record-sheet";
import { AgreementSection } from "@/components/growth/agreement-section";
import { CheckInsSection } from "@/components/growth/checkins-section";
import { ClosingSection } from "@/components/growth/closing-section";
import { FamilySection, type MessageChoice } from "@/components/growth/family-section";
import { PrintPlanButton } from "@/components/growth/print-plan-button";
import { PlanSteps, planSteps, sectionId } from "@/components/growth/plan-steps";
import { PlanGauge } from "@/components/growth/plan-gauge";
import { PlanSection } from "@/components/growth/plan-section";
import { planPrintInputs } from "@/lib/growth/print";
import { GoalsSection } from "@/components/growth/goals-section";
import { TakeButton } from "@/components/growth/take-button";

// One Growth Plan, the same page for the educator and for their coordinator (docs/base-growth-plan.md, point 1): what each
// one can write is what changes. The sections come from the flow of the service (lib/growth/flow.ts): their order, their
// names, and the ones turned off do not show. Built so far: self-assessment, goals and actions (with notes), agreement
// (drawn signatures), check-ins (appointments of Calendar) and the closing review. Family feedback will join the same list.

const BUILT: StepKey[] = ["self_assessment", "goals", "agreement", "check_ins", "family_feedback", "closing"];

export async function PlanPage({ planId, me }: { planId: string; me: CurrentUser }) {
  if (!me.service) notFound();
  const flow = await readFlowOf(me.service.id);
  const selfOn = stepOf(flow, "self_assessment").on;
  const [plan, record] = await Promise.all([
    readPlan(planId, me),
    selfOn ? readRecord("growth_self", planId, me) : null,
  ]);
  if (!plan || (selfOn && !record)) notFound();
  const dateFormat = me.profile?.dateFormat ?? "dd/mm/yyyy";
  const timeZone = timeZoneOf(me);
  const today = todayIn(timeZone);
  const familyOn = stepOf(flow, "family_feedback").on;
  const [checkIns, closingRecord, rounds, shared] = await Promise.all([
    readCheckIns(plan.id, plan.educatorId, plan.startedOn, today),
    plan.closingStartedOn ? readRecord("growth_closing", planId, me) : null,
    familyOn && plan.canManage ? readRounds(plan.id) : [],
    familyOn && !plan.canManage ? readShared(plan.id) : [],
  ]);
  // Who can be asked, and the messages to start from, only when the coordinator can start a round now.
  const canAsk = familyOn && plan.canManage && plan.canEdit && !rounds.some((r) => r.status === "open");
  const [contacts, myMessage, serviceForm, myTemplates] = await Promise.all([
    canAsk ? readFamilyContacts(plan.educatorId, today) : [],
    canAsk ? readMyMessage(me.id) : null,
    canAsk ? effectiveForm("growth_family", me.service.id) : null,
    canAsk ? readFamilyTemplates() : [],
  ]);
  // The questions to start from: the service's own, the two examples, and her templates.
  const questionSets: QuestionSet[] = serviceForm
    ? [
        { key: "service", label: "Questions of the service", ...flatten(serviceForm.content) },
        ...EXAMPLE_SETS,
        ...myTemplates,
      ]
    : [];
  const messages: MessageChoice[] = [{ key: "base", label: "NQSphere message", ...BASE_MESSAGE }];
  if (flow.familyMessage) messages.push({ key: "service", label: "Message of the service", ...flow.familyMessage });
  if (myMessage) messages.push({ key: "mine", label: "My message", ...myMessage });

  // Under an answer that can go into the plan: "Add as a goal", or that it is already there (lib/growth/actions.ts, takeIntoPlan).
  const extras: Record<string, React.ReactNode> = {};
  if (record) {
    for (const f of record.form.content.sections.flatMap((s) => s.fields)) {
      const answer = record.answers[f.key];
      const rated = f.type === "rating" && f.offerGoal && answer === "improving";
      const written =
        (f.type === "short_text" || f.type === "long_text") && f.inPlan && typeof answer === "string" && answer !== "";
      if (!rated && !written) continue;
      extras[f.key] = plan.goals.some((g) => g.sourceKey === f.key) ? (
        <div className="mt-2">
          <Pill tone="ok">In the plan</Pill>
        </div>
      ) : plan.canEdit ? (
        <TakeButton planId={plan.id} questionKey={f.key} label={rated ? "Add as a goal" : "Add to my plan"} />
      ) : null;
    }
  }

  // The closing review is written by two: each one their part. It opens ready to write while that part is empty.
  const closingMine = closingRecord
    ? closingRecord.form.content.sections
        .filter((x) => closingRecord.editSections?.includes(x.key))
        .flatMap((x) => x.fields)
    : [];
  const closingEmpty = closingMine.every((f) => closingRecord?.answers[f.key] === undefined);
  const closingWritable =
    Boolean(closingRecord?.canEdit) && plan.status === "open" && !(plan.mine && plan.closing.educator);

  // A new plan starts its self-assessment with the ratings of the last closing review, until the educator saves it.
  const lastRatings = record && !plan.selfDone ? await readLastRatings(plan.id, record.form.content) : {};
  const selfAnswers = record ? { ...lastRatings, ...record.answers } : undefined;
  const fromLast = Object.keys(lastRatings).length > 0;

  const printSheets = planPrintInputs({
    plan,
    flow,
    serviceName: me.service?.name,
    self: record ? { content: record.form.content, answers: record.answers } : null,
    closing: closingRecord
      ? { content: closingRecord.form.content, answers: closingRecord.answers, compare: selfAnswers }
      : null,
    checkIns,
    dateFormat,
    timeZone,
  });

  const sections = stepsOn(flow).filter((s) => BUILT.includes(s.key));
  const body = (key: StepKey) => {
    switch (key) {
      case "self_assessment":
        return record ? (
          <FormSheet
            {...sheetProps("growth_self", planId, record, me, ["Educator", plan.educatorName])}
            answers={selfAnswers!}
            {...(fromLast && {
              note: "The areas come from the closing review of the last plan. Change what you need and save.",
            })}
            canEdit={record.canEdit && plan.status === "open"}
            startEditing={!plan.selfDone && plan.mine && plan.canEdit}
            extras={extras}
          />
        ) : null;
      case "goals":
        return (
          <GoalsSection
            plan={plan}
            dateFormat={dateFormat}
            timeZone={timeZone}
            fromSelfAssessment={selfOn}
            checkInDates={Object.fromEntries(checkIns.map((c) => [c.id, c.date]))}
          />
        );
      case "agreement":
        return <AgreementSection plan={plan} dateFormat={dateFormat} timeZone={timeZone} />;
      case "check_ins":
        return (
          <CheckInsSection
            plan={plan}
            checkIns={checkIns}
            months={flow.checkInMonths}
            today={today}
            canCalendar={hasAuth(me, AUTH.CALENDAR_CREATE)}
            dateFormat={dateFormat}
            timeZone={timeZone}
          />
        );
      case "family_feedback":
        return (
          <FamilySection
            plan={plan}
            coordinator={plan.canManage}
            rounds={rounds}
            contacts={contacts}
            shared={shared}
            messages={messages}
            questionSets={questionSets}
            closesDefault={addDays(today, CLOSES_IN_DAYS)}
            serviceName={me.service?.name ?? ""}
            coordinatorName={me.profile?.fullName ?? ""}
            dateFormat={dateFormat}
            timeZone={timeZone}
          />
        );
      case "closing":
        return (
          <ClosingSection
            plan={plan}
            dateFormat={dateFormat}
            timeZone={timeZone}
            sheet={
              closingRecord
                ? {
                    ...sheetProps("growth_closing", planId, closingRecord, me, ["Educator", plan.educatorName]),
                    canEdit: closingWritable,
                    startEditing: closingWritable && closingMine.length > 0 && closingEmpty,
                    lockedNote: plan.mine ? "your coordinator writes this part" : "the educator writes this part",
                    compare: selfAnswers,
                    saveLabel: "Save my part",
                    saveNote: "Signing saves it too.",
                  }
                : undefined
            }
          />
        );
      default:
        return null;
    }
  };

  const boxes = planSteps({
    plan,
    flow,
    checkIns,
    rounds,
    shared,
    today,
    dateFormat,
    timeZone,
    coordinatorName: plan.coordinators[0]?.name ?? "",
    built: BUILT,
  });

  return (
    <div className="space-y-6">
      {/* The boxes stay at the top while the page scrolls (Irene, 06/12/2026: "no puede estar fijo?"). */}
      <div className="sticky top-0 z-20 -mx-1 -mt-1 flex flex-wrap items-stretch gap-2.5 bg-nq-page px-1 pb-2 pt-1">
        <div className="min-w-0 flex-1">
          <PlanSteps steps={boxes} />
        </div>
        <PlanGauge plan={plan} />
      </div>
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-[14px] border border-nq-line bg-white px-6 py-4">
        <div>
          <p className="text-lg font-medium">Professional Growth Plan</p>
          <p className="text-[13px] text-nq-ink2">
            {plan.educatorName} · Coordinator:{" "}
            {plan.coordinators.length ? plan.coordinators.map((c) => c.name).join(", ") : "none yet"}
          </p>
        </div>
        <div className="flex flex-col items-end gap-2 text-right text-[13px] text-nq-ink2">
          <PrintPlanButton sheets={printSheets} />
          <Pill tone={plan.status === "open" ? "accent" : "neutral"}>
            {plan.status === "closed" ? "Closed" : plan.closingStartedOn ? "Closing" : "Open"}
          </Pill>
          <p className="mt-1">
            Started {formatDate(plan.startedOn, dateFormat, timeZone)}
            {plan.closedOn && ` · Closed ${formatDate(plan.closedOn, dateFormat, timeZone)}`}
          </p>
        </div>
      </div>
      <p className="-mt-4 text-[13px] text-nq-ink3">
        One document for the whole plan: {plan.educatorName} and their coordinator both see it and both can write in it.
        Every note says who wrote it and when.
      </p>

      <div className="space-y-8">
        {sections.map((s, i) => (
          // The self-assessment is done once and not used again during the year: it starts folded once it is done
          // (Irene, 07/12/2026). The rest start open.
          <PlanSection
            key={s.key}
            id={sectionId(s.key)}
            rememberAs={`plan:${plan.id}:${s.key}`}
            number={i + 1}
            title={s.name}
            summary={boxes.find((b) => b.key === s.key)?.note}
            defaultOpen={!(s.key === "self_assessment" && plan.selfDone)}
          >
            {body(s.key)}
          </PlanSection>
        ))}
      </div>
    </div>
  );
}
