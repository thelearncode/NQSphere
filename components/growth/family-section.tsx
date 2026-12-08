"use client";

import { useState } from "react";
import { Mail } from "lucide-react";
import { Fold, FoldBody, FoldToggle, useFold } from "@/components/app-shell/fold";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Pill } from "@/components/app-shell/page-parts";
import { FamilyAnswers } from "@/components/feedback/family-answers";
import { FamilyParents } from "@/components/growth/family-parents";
import { FamilyQuestions } from "@/components/growth/family-questions";
import { kindOf, QUESTION_KIND_LABEL, toContent, type QuestionSet } from "@/lib/growth/family-questions";
import { Field, FormError, textareaClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { formatDate, formatDateTime, type DateFormat } from "@/lib/date-format";
import { ok, type ActionResult } from "@/lib/action-result";
import {
  closeFamilyRound,
  remindFamily,
  saveMyMessage,
  sendFamilyRound,
  setAnswerName,
  shareFamilyAnswers,
} from "@/lib/growth/feedback-actions";
import {
  fieldsOf,
  fillMessage,
  MESSAGE_LIMITS,
  PLACEHOLDERS,
  type FamilyContact,
  type FeedbackRequest,
  type FeedbackRound,
  type SharedFeedback,
} from "@/lib/growth/feedback";
import type { PlanView } from "@/lib/growth/types";

// Section 5 of the plan: Family feedback (docs/base-growth-plan.md, point 5; Irene, 06/12/2026). The coordinator asks the
// parents of the educator by email, reads each answer in the list of parents, and ticks the ones the educator may see (Irene,
// 07/12/2026: no averages and no summary, only the individual answers). The educator only sees what was ticked (the database
// takes out the rest). What each one can do is checked again on the server.

type Dates = { dateFormat: DateFormat; timeZone: string };
export type MessageChoice = { key: string; label: string; subject: string; body: string };

export function FamilySection({
  plan,
  coordinator,
  rounds,
  contacts,
  shared,
  messages,
  questionSets,
  closesDefault,
  serviceName,
  coordinatorName,
  dateFormat,
  timeZone,
}: {
  plan: PlanView;
  /** The person logged in is a coordinator of the educator (not the educator): the one who asks and shares. */
  coordinator: boolean;
  rounds: FeedbackRound[];
  contacts: FamilyContact[];
  shared: SharedFeedback[];
  messages: MessageChoice[];
  /** The questions to start from: the service's, the examples and the coordinator's own templates. */
  questionSets: QuestionSet[];
  closesDefault: string;
  serviceName: string;
  coordinatorName: string;
} & Dates) {
  const dates = { dateFormat, timeZone };
  const open = rounds.find((r) => r.status === "open");

  if (!coordinator) {
    return (
      <div className="space-y-4">
        {shared.length === 0 && (
          <p className="text-sm text-nq-ink3">
            {plan.mine
              ? "Your coordinator can ask the parents of your children for feedback. What they decide to share with you appears here."
              : "Nothing has been shared with the educator yet."}
          </p>
        )}
        {shared.length > 0 && <SharedView planId={plan.id} shared={shared} {...dates} />}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {rounds.length === 0 && (
        <p className="text-sm text-nq-ink3">
          No family feedback yet. Ask the parents of {plan.educatorName}&apos;s children: each one gets an email with
          their own link. What they answer comes to you first, and you tick the answers {plan.educatorName} can see.
        </p>
      )}
      {!open && plan.canEdit && questionSets.length > 0 && (
        <NewRound
          planId={plan.id}
          contacts={contacts}
          messages={messages}
          questionSets={questionSets}
          closesDefault={closesDefault}
          educator={plan.educatorName}
          coordinatorName={coordinatorName}
          serviceName={serviceName}
          {...dates}
        />
      )}
      {rounds.map((r, i) => (
        <RoundCard key={r.id} round={r} defaultOpen={i === 0} plan={plan} serviceName={serviceName} {...dates} />
      ))}
    </div>
  );
}

function NewRound({
  planId,
  contacts,
  messages,
  questionSets,
  closesDefault,
  educator,
  coordinatorName,
  serviceName,
  dateFormat,
  timeZone,
}: {
  planId: string;
  contacts: FamilyContact[];
  messages: MessageChoice[];
  questionSets: QuestionSet[];
  closesDefault: string;
  educator: string;
  coordinatorName: string;
  serviceName: string;
} & Dates) {
  const [open, setOpen] = useState(false);
  const start = messages[messages.length - 1];
  // Everybody with an email starts ticked: she unticks the exceptions (Irene, 07/12/2026, option A of the sketch).
  const [picked, setPicked] = useState<Set<string>>(
    () => new Set(contacts.filter((c) => c.email).map((c) => c.contactId)),
  );
  // The questions the parents will answer: she starts from the first set (the questions of the service) and can change them.
  const [questions, setQuestions] = useState(() => ({
    title: questionSets[0].title,
    fields: questionSets[0].fields.map((f) => ({ ...f })),
  }));
  const [choice, setChoice] = useState(start.key);
  const [subject, setSubject] = useState(start.subject);
  const [body, setBody] = useState(start.body);
  const [closesOn, setClosesOn] = useState(closesDefault);
  const { pending, error, run } = useAction();

  if (!open) {
    return (
      <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Mail className="size-4" strokeWidth={1.75} /> Ask the parents
      </Button>
    );
  }
  const pick = (key: string) => {
    const m = messages.find((x) => x.key === key);
    if (!m) return;
    setChoice(key);
    setSubject(m.subject);
    setBody(m.body);
  };
  const vars = {
    educator,
    coordinator: coordinatorName,
    service: serviceName,
    closingDate: closesOn ? formatDate(closesOn, dateFormat, timeZone) : "{closing date}",
  };

  return (
    <div className="space-y-4 rounded-[14px] border border-dashed border-nq-line2 p-5">
      <FamilyParents contacts={contacts} picked={picked} onChange={setPicked} educator={educator} />

      <FamilyQuestions sets={questionSets} title={questions.title} fields={questions.fields} onChange={setQuestions} />

      <div className="space-y-2">
        <p className="font-medium">The email</p>
        {messages.length > 1 && (
          <Field label="Start from" htmlFor="family-message">
            <select
              id="family-message"
              value={choice}
              onChange={(e) => pick(e.target.value)}
              className="h-9 w-full rounded-md border border-nq-line bg-white px-2 text-sm"
            >
              {messages.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.label}
                </option>
              ))}
            </select>
          </Field>
        )}
        <Input
          aria-label="Subject"
          value={subject}
          maxLength={MESSAGE_LIMITS.subject}
          onChange={(e) => setSubject(e.target.value)}
          className="bg-white"
        />
        <textarea
          aria-label="Message"
          value={body}
          maxLength={MESSAGE_LIMITS.body}
          onChange={(e) => setBody(e.target.value)}
          className={`${textareaClass} min-h-[130px]`}
        />
        <p className="text-xs text-nq-ink3">
          You can use {PLACEHOLDERS.join(", ")}. The link and the sentence about who sees the answers are always added.
        </p>
        <p className="rounded-lg bg-nq-page px-3 py-2 text-[13px] text-nq-ink2">
          <span className="font-medium">{fillMessage(subject, vars)}</span>
          <br />
          {fillMessage(body, vars)}
        </p>
        {/* One way to keep the message (Irene, 07/12/2026: a tick and a button did the same): the button, on its own. */}
        <SaveMine subject={subject} body={body} />
      </div>

      <Field label="Please answer by" htmlFor="family-closes">
        <Input
          id="family-closes"
          type="date"
          value={closesOn}
          onChange={(e) => setClosesOn(e.target.value)}
          className="w-44 bg-white"
        />
      </Field>

      <FormError message={error} />
      <div className="flex gap-2">
        <Button
          type="button"
          disabled={
            pending ||
            picked.size === 0 ||
            !closesOn ||
            questions.fields.length === 0 ||
            questions.fields.some((q) => !q.label.trim())
          }
          onClick={() =>
            run(
              () =>
                sendFamilyRound(planId, {
                  contactIds: [...picked],
                  subject,
                  body,
                  closesOn,
                  form: toContent(questions.title, questions.fields),
                }),
              () => setOpen(false),
            )
          }
        >
          {pending ? "Sending..." : picked.size === 1 ? "Send 1 email" : `Send ${picked.size} emails`}
        </Button>
        <Button type="button" variant="outline" disabled={pending} onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

/** Keeps this subject and message as the coordinator's own, for the next rounds. It does not send anything. */
function SaveMine({ subject, body }: { subject: string; body: string }) {
  const [saved, setSaved] = useState(false);
  const { pending, error, run } = useAction();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={pending}
        onClick={() => {
          setSaved(false);
          run(
            () => saveMyMessage(subject, body),
            () => setSaved(true),
          );
        }}
      >
        Save as my message
      </Button>
      {saved && !error && <span className="text-[13px] text-nq-ok">Saved. It will be there next time.</span>}
      {error && <span className="text-[13px] text-nq-bad">{error}</span>}
    </div>
  );
}

function RoundCard({
  round,
  plan,
  serviceName,
  defaultOpen,
  dateFormat,
  timeZone,
}: {
  round: FeedbackRound;
  plan: PlanView;
  serviceName: string;
  /** The last round starts open; the older ones folded (the same as the check-ins). */
  defaultOpen: boolean;
} & Dates) {
  const [open, setOpen] = useFold(`round:${round.id}`, defaultOpen);
  const { pending, error, run } = useAction();
  const answered = round.requests.filter((q) => q.answeredAt);
  const sharedCount = answered.filter((q) => q.sharedAt).length;
  const tone = round.status === "open" ? "accent" : "neutral";
  const label = round.status === "open" ? "Open" : "Closed";
  const late = round.status === "open" && round.closesOn < new Date().toISOString().slice(0, 10);
  const waiting = round.requests.length - answered.length;

  return (
    <div className="space-y-3 rounded-[14px] border border-nq-line bg-white px-5 py-4">
      <div className="flex flex-wrap items-center gap-2">
        <FoldToggle
          open={open}
          onToggle={() => setOpen(!open)}
          label={open ? "Fold this round" : "Open this round"}
          className="rounded-md p-0.5 text-nq-ink3 hover:bg-nq-hover"
        />
        <Pill tone={tone}>{label}</Pill>
        <span className="text-[13px] text-nq-ink2">
          Asked {formatDate(round.createdAt, dateFormat, timeZone)} by {round.createdByName} · answers asked by{" "}
          {formatDate(round.closesOn, dateFormat, timeZone)}
        </span>
        <span className="flex-1" />
        <span className="text-[13px] font-medium">
          {answered.length} of {round.requests.length} answered
          {sharedCount > 0 && <span className="font-normal text-nq-ink2"> · {sharedCount} shared</span>}
        </span>
      </div>

      <FoldBody open={open} className="space-y-3">
        {late && (
          <p className="text-[13px] text-nq-warn">
            The day to answer has passed. Close the round when you have what you need.
          </p>
        )}

        <RoundPeople round={round} educator={plan.educatorName} canEdit={plan.canEdit} {...{ dateFormat, timeZone }} />

        <SentWith round={round} educator={plan.educatorName} serviceName={serviceName} {...{ dateFormat, timeZone }} />

        {round.status === "open" && plan.canEdit && (
          <div className="flex flex-wrap gap-2">
            {waiting > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={pending}
                onClick={() => run(() => remindFamily(round.id))}
              >
                Remind the {waiting === 1 ? "one who has" : `${waiting} who have`} not answered
              </Button>
            )}
            <Button type="button" size="sm" disabled={pending} onClick={() => run(() => closeFamilyRound(round.id))}>
              Close the round
            </Button>
            <p className="basis-full text-xs text-nq-ink3">
              Closing makes the links stop working. You can share answers before or after closing.
            </p>
          </div>
        )}
        <FormError message={error} />
      </FoldBody>
    </div>
  );
}

const STATUS_COLUMNS: ListColumn[] = [
  { key: "name", label: "Parent" },
  { key: "email", label: "Email" },
  { key: "status", label: "Status" },
  { key: "when", label: "Date", type: "date" },
  { key: "answer", label: "Answer" },
  { key: "educator", label: "Educator sees" },
];

/**
 * Who was asked in a round, what each one answered, and what the educator sees (Irene, 07/12/2026: "tengo que saber la respuesta
 * de cada padre, en la lista de padres, y en ese momento, con un check, indicar que se comparta con la educadora"). The list is
 * the common one (search, sort, filter by status). A parent who answered has a button to read their answer under the list; the
 * tick in front of the row shares that answer with the educator (and takes it back when unticked). The ones who did not
 * answer can't be ticked. There is no summary and there are no averages: only the individual answers.
 */
function RoundPeople({
  round,
  educator,
  canEdit,
  dateFormat,
  timeZone,
}: { round: FeedbackRound; educator: string; canEdit: boolean } & Dates) {
  const day = (ts: string) => new Date(ts).toLocaleDateString("en-CA", { timeZone });
  const state = (q: FeedbackRequest) =>
    q.answeredAt ? "Answered" : q.sendError ? "Email failed" : q.sentAt ? "Waiting" : "Not sent";
  const count = (name: string) => round.requests.filter((q) => state(q) === name).length;
  const { pending, error, run } = useAction();
  const [reading, setReading] = useState<Set<string>>(new Set());
  const answered = round.requests.filter((q) => q.answeredAt);
  const selected = new Set(round.requests.filter((q) => q.sharedAt).map((q) => q.id));
  const disabled = new Set(round.requests.filter((q) => !q.answeredAt || !canEdit).map((q) => q.id));
  const toggleReading = (id: string) =>
    setReading((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const rows: ListRow[] = round.requests.map((q) => {
    const st = state(q);
    const at = q.answeredAt ?? q.sentAt;
    return {
      id: q.id,
      cells: {
        name: { value: q.contactName },
        email: { value: q.email },
        status: {
          value: st,
          show: (
            <span
              title={q.sendError ?? undefined}
              className={st === "Answered" ? "text-nq-ok" : st === "Email failed" ? "text-nq-bad" : "text-nq-ink3"}
            >
              {st}
            </span>
          ),
        },
        when: { value: at ? day(at) : null, show: at ? formatDate(at, dateFormat, timeZone) : "" },
        answer: {
          value: q.answeredAt ? "Read" : "",
          show: q.answeredAt ? (
            <button
              type="button"
              aria-expanded={reading.has(q.id)}
              onClick={() => toggleReading(q.id)}
              className="rounded-md px-1.5 py-0.5 text-[13px] text-nq-acc hover:bg-nq-hover"
            >
              {reading.has(q.id) ? "Hide answer" : "Read answer"}
            </button>
          ) : (
            ""
          ),
        },
        educator: {
          value: !q.answeredAt ? "" : q.sharedAt ? "Shared" : "Not shared",
          show: !q.answeredAt ? (
            ""
          ) : q.sharedAt ? (
            <span className="text-nq-ok">Shared</span>
          ) : (
            <span className="text-nq-ink3">Not shared</span>
          ),
        },
      },
    };
  });

  /** Ticks share, unticks take back: what changed goes to the server in one or two calls. */
  const change = (next: Set<string>) => {
    const added = [...next].filter((id) => !selected.has(id));
    const removed = [...selected].filter((id) => !next.has(id));
    run(async (): Promise<ActionResult> => {
      if (added.length) {
        const r = await shareFamilyAnswers(round.id, added, true);
        if (r.error !== undefined) return r;
      }
      if (removed.length) {
        const r = await shareFamilyAnswers(round.id, removed, false);
        if (r.error !== undefined) return r;
      }
      return ok("Saved.");
    });
  };

  const failed = count("Email failed");
  const notSent = count("Not sent");
  const sharedCount = selected.size;
  return (
    <Fold
      title="Who was asked"
      rememberAs={`round:${round.id}:people`}
      summary={
        <>
          {count("Answered")} answered · {count("Waiting")} waiting
          {sharedCount > 0 && ` · ${sharedCount} shared with ${educator}`}
          {failed > 0 && <span className="text-nq-bad"> · {failed} email failed</span>}
          {notSent > 0 && ` · ${notSent} not sent`}
        </>
      }
      defaultOpen={round.requests.length <= 5 || answered.length > 0}
    >
      <div className="space-y-3">
        {answered.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-nq-ink2">
            <span>
              {canEdit
                ? `Read each answer, then tick the ones ${educator} can see. They see an answer as soon as you tick it, and only the ones you tick.`
                : "Answers that came in."}
            </span>
            <button
              type="button"
              onClick={() => setReading(reading.size > 0 ? new Set() : new Set(answered.map((q) => q.id)))}
              className="rounded-md px-1.5 py-0.5 text-nq-acc hover:bg-nq-hover"
            >
              {reading.size > 0 ? "Hide all answers" : "Read all answers"}
            </button>
            {pending && <span className="text-nq-ink3">Saving...</span>}
          </div>
        )}
        <FormError message={error} />
        <DataList
          id={`round-${round.id.slice(0, 8)}`}
          columns={STATUS_COLUMNS}
          rows={rows}
          empty="Nobody was asked."
          noun={["parent", "parents"]}
          selection={answered.length > 0 ? { selected, disabled, onChange: change } : undefined}
        />
        {answered
          .filter((q) => reading.has(q.id))
          .map((q) => (
            <AnswerCard
              key={q.id}
              round={round}
              request={q}
              educator={educator}
              canEdit={canEdit}
              {...{ dateFormat, timeZone }}
            />
          ))}
      </div>
    </Fold>
  );
}

/** What one parent answered, as the coordinator reads it, and whether the educator sees it (the tick is in the list). */
function AnswerCard({
  round,
  request: q,
  educator,
  canEdit,
  dateFormat,
  timeZone,
}: { round: FeedbackRound; request: FeedbackRequest; educator: string; canEdit: boolean } & Dates) {
  const { pending, error, run } = useAction();
  return (
    <div className="space-y-3 rounded-[12px] border border-nq-line bg-nq-page px-4 py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <p className="font-medium">{q.contactName}</p>
        <span className="text-xs text-nq-ink3">answered {formatDateTime(q.answeredAt!, dateFormat, timeZone)}</span>
        <span className="flex-1" />
        <span className={`text-[13px] ${q.sharedAt ? "text-nq-ok" : "text-nq-ink3"}`}>
          {q.sharedAt ? `${educator} can see this answer` : `${educator} can't see this answer`}
        </span>
      </div>
      <FamilyAnswers fields={fieldsOf(round.form)} answers={q.answers ?? {}} />
      <div className="border-t border-nq-line pt-2 text-[13px]">
        {q.mayName ? (
          <label className={`flex items-center gap-2 ${canEdit ? "cursor-pointer" : "opacity-70"}`}>
            <input
              type="checkbox"
              disabled={!canEdit || pending}
              checked={q.nameVisible}
              onChange={(e) => run(() => setAnswerName(q.id, e.target.checked))}
              className="size-4 accent-nq-acc"
            />
            <span>
              Show their name to {educator}
              <span className="text-nq-ink3"> · they ticked that {educator} may see it</span>
            </span>
          </label>
        ) : (
          <p className="text-nq-ink3">They did not tick the box about their name: {educator} will not see it.</p>
        )}
        <FormError message={error} />
      </div>
    </div>
  );
}

/**
 * What this round sent (Irene, 07/12/2026: "necesito poder ver lo que mandé, a quién, las preguntas"): the email as the parents
 * got it and the questions they were asked. The round keeps its own copy of both, so this is what went out, whatever the
 * templates say now. Folded: it is there when she needs it. Who it went to and when is the list above.
 */
function SentWith({
  round,
  educator,
  serviceName,
  dateFormat,
  timeZone,
}: { round: FeedbackRound; educator: string; serviceName: string } & Dates) {
  const vars = {
    educator,
    coordinator: round.createdByName,
    service: serviceName,
    closingDate: formatDate(round.closesOn, dateFormat, timeZone),
  };
  const questions = fieldsOf(round.form).filter((f) => f.type !== "info");
  return (
    <Fold
      small
      title="What was sent"
      rememberAs={`round:${round.id}:sent`}
      summary={`the email and ${questions.length} ${questions.length === 1 ? "question" : "questions"}`}
      className="border-t border-nq-line pt-3"
    >
      <div className="space-y-3 pl-5 text-sm">
        <div>
          <p className="text-xs text-nq-ink3">
            The email, as the {round.requests.length === 1 ? "parent" : "parents"} got it. Each one also got their own
            link and the sentence about who sees the answers.
          </p>
          <p className="mt-1 rounded-lg bg-nq-page px-3 py-2 text-[13px] text-nq-ink2">
            <span className="font-medium">{fillMessage(round.subject, vars)}</span>
            <br />
            <span className="whitespace-pre-line">{fillMessage(round.body, vars)}</span>
          </p>
        </div>
        <div>
          <p className="text-xs text-nq-ink3">The questions they were asked</p>
          <ol className="mt-1 space-y-1">
            {questions.map((f, i) => {
              const kind = kindOf(f);
              return (
                <li key={f.key} className="flex flex-wrap items-baseline gap-2">
                  <span className="w-5 text-right text-xs text-nq-ink3">{i + 1}</span>
                  <span className="min-w-0 flex-1">{f.label}</span>
                  <span className="text-xs text-nq-ink3">{kind === "other" ? f.type : QUESTION_KIND_LABEL[kind]}</span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </Fold>
  );
}

/** What the educator sees: the answers the coordinator ticked, one by one, with the name only when the parent allowed it. */
function SharedView({ planId, shared, dateFormat, timeZone }: { planId: string; shared: SharedFeedback[] } & Dates) {
  return (
    <Fold
      title="What the parents said"
      rememberAs={`plan:${planId}:parents-said`}
      summary={`${shared.length} ${shared.length === 1 ? "answer" : "answers"} shared by your coordinator`}
      defaultOpen={shared.length <= 5}
    >
      <ul className="space-y-3">
        {shared.map((r) => (
          <li key={r.id} className="space-y-3 rounded-[12px] border border-nq-line bg-white px-4 py-3">
            <p className="flex flex-wrap items-baseline gap-x-3 text-sm">
              <span className="font-medium">{r.name ?? "A parent"}</span>
              <span className="text-xs text-nq-ink3">
                asked {formatDate(r.askedAt, dateFormat, timeZone)} · shared by {r.sharedBy}{" "}
                {formatDate(r.sharedAt, dateFormat, timeZone)}
              </span>
            </p>
            <FamilyAnswers fields={fieldsOf(r.form)} answers={r.answers} />
          </li>
        ))}
      </ul>
    </Fold>
  );
}
