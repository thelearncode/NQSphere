"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Pill } from "@/components/app-shell/page-parts";
import { FormError, textareaClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { SignatureBox } from "@/components/signature/signature-box";
import { formatDate, formatDateTime, type DateFormat } from "@/lib/date-format";
import { decideAgreement, sendAgreement, withdrawAgreement } from "@/lib/growth/agreement-actions";
import { AGREEMENT_STATUS_LABEL, type Agreement, type PlanView } from "@/lib/growth/types";

// Section 3 of the plan: Agreement (docs/base-growth-plan.md, point 4; Irene, 06/12/2026: drawn signature). The educator
// signs when they send the plan, their coordinator when they accept it. Every round stays in the history.

const STATEMENT = "I have read the whole plan above and I agree to it.";

type Dates = { dateFormat: DateFormat; timeZone: string };

export function AgreementSection({ plan, dateFormat, timeZone }: { plan: PlanView } & Dates) {
  const dates = { dateFormat, timeZone };
  const last = plan.agreements[plan.agreements.length - 1];
  const earlier = plan.agreements.slice(0, -1).reverse();
  const hasGoals = plan.goals.some((g) => g.status === "active" || g.status === "achieved");
  // Who can send: the educator, when nothing waits and the plan is not agreed as it stands now.
  const canSend =
    plan.mine &&
    plan.canEdit &&
    last?.status !== "waiting" &&
    (!last || last.status !== "agreed" || plan.goalsChangedSinceAgreement);

  return (
    <div className="space-y-4">
      {!last && (
        <p className="text-sm text-nq-ink3">
          Not sent yet.{" "}
          {plan.mine
            ? "When your goals are ready, sign and send the plan to your coordinator."
            : "The educator signs and sends the plan when their goals are ready."}
        </p>
      )}

      {last && <Round agreement={last} plan={plan} {...dates} />}

      {plan.goalsChangedSinceAgreement && last?.status === "agreed" && (
        <p className="rounded-lg border border-nq-warn/30 bg-nq-warnbg px-3.5 py-2.5 text-[13px]">
          The goals changed since the plan was agreed.{" "}
          {plan.mine
            ? "Send it again so your coordinator can agree to the new plan."
            : "The educator has to send it again."}
        </p>
      )}

      {plan.goalsChangedSinceAgreement && last?.status === "waiting" && (
        <p className="rounded-lg border border-nq-warn/30 bg-nq-warnbg px-3.5 py-2.5 text-[13px]">
          The goals changed after the plan was sent.{" "}
          {plan.mine
            ? "Take it back and send it again, so what you sign is the plan as it is now."
            : "It can't be accepted as it is: request changes, or ask the educator to send it again."}
        </p>
      )}

      {plan.canDecideAgreement && last?.status === "waiting" && (
        <DecidePanel planId={plan.id} blocked={plan.goalsChangedSinceAgreement} />
      )}
      {canSend && (
        <SendPanel
          planId={plan.id}
          hasGoals={hasGoals}
          again={Boolean(last)}
          coordinator={plan.coordinators[0]?.name}
        />
      )}

      {earlier.length > 0 && (
        <div>
          <p className="mb-1.5 text-[13px] font-medium text-nq-ink2">Earlier rounds</p>
          <ul className="space-y-1 text-[13px] text-nq-ink2">
            {earlier.map((a) => (
              <li key={a.id}>
                Round {a.number} · sent {formatDate(a.sentAt, dateFormat, timeZone)} ·{" "}
                {AGREEMENT_STATUS_LABEL[a.status].label}
                {a.decidedByName && ` by ${a.decidedByName}`}
                {a.comment && <span className="text-nq-ink3"> · &ldquo;{a.comment}&rdquo;</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function Drawing({
  title,
  name,
  when,
  image,
}: {
  title: string;
  name: string | null;
  when: string | null;
  image: string | null;
}) {
  return (
    <div className="min-w-0 flex-1 basis-60">
      <p className="text-xs text-nq-ink3">{title}</p>
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element -- a small PNG kept in the database
        <img
          src={image}
          alt={`Signature of ${name ?? title}`}
          className="mt-1 h-24 w-full max-w-xs rounded-lg border border-nq-line bg-white object-contain"
        />
      ) : (
        <p className="mt-1 flex h-24 max-w-xs items-center justify-center rounded-lg border border-dashed border-nq-line2 text-[13px] text-nq-ink3">
          Not signed yet
        </p>
      )}
      <p className="mt-1 text-[13px]">
        {name ?? "—"}
        {when && <span className="text-nq-ink3"> · {when}</span>}
      </p>
    </div>
  );
}

function Round({ agreement: a, plan, dateFormat, timeZone }: { agreement: Agreement; plan: PlanView } & Dates) {
  const status = AGREEMENT_STATUS_LABEL[a.status];
  const { pending, error, run } = useAction();
  return (
    <div className="space-y-3 rounded-[14px] border border-nq-line bg-white px-5 py-4">
      <div className="flex flex-wrap items-center gap-2">
        <Pill tone={status.tone}>{status.label}</Pill>
        <span className="text-[13px] text-nq-ink2">
          Round {a.number} · sent {formatDateTime(a.sentAt, dateFormat, timeZone)}
        </span>
      </div>
      <div className="flex flex-wrap gap-6">
        <Drawing
          title="Educator"
          name={a.educatorName}
          when={formatDate(a.sentAt, dateFormat, timeZone)}
          image={a.educatorSignature}
        />
        <Drawing
          title="Coordinator"
          name={a.status === "agreed" ? a.decidedByName : null}
          when={a.status === "agreed" && a.decidedAt ? formatDate(a.decidedAt, dateFormat, timeZone) : null}
          image={a.coordinatorSignature}
        />
      </div>
      {(a.status === "changes_requested" || a.status === "rejected") && (
        <p className="text-[13px]">
          {a.decidedByName ?? "Your coordinator"} {a.status === "rejected" ? "rejected it" : "asked for changes"}
          {a.decidedAt && ` on ${formatDate(a.decidedAt, dateFormat, timeZone)}`}.
          {a.comment && <span className="mt-1 block">&ldquo;{a.comment}&rdquo;</span>}
          {plan.mine && plan.canEdit && (
            <span className="mt-1 block text-nq-ink2">Change your goals and send the plan again.</span>
          )}
        </p>
      )}
      {a.status === "waiting" && plan.mine && plan.canEdit && (
        <div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pending}
            onClick={() => run(() => withdrawAgreement(plan.id))}
          >
            Take it back
          </Button>
          <p className="mt-1 text-xs text-nq-ink3">
            Take it back to change your goals; you sign again when you send it.
          </p>
          <FormError message={error} />
        </div>
      )}
    </div>
  );
}

function SendPanel({
  planId,
  hasGoals,
  again,
  coordinator,
}: {
  planId: string;
  hasGoals: boolean;
  again: boolean;
  coordinator?: string;
}) {
  const [agreed, setAgreed] = useState(false);
  const [signature, setSignature] = useState<string | null>(null);
  const { pending, error, run } = useAction();
  return (
    <div className="space-y-3 rounded-[14px] border border-dashed border-nq-line2 px-5 py-4">
      <p className="font-medium">{again ? "Send the plan again" : "Sign and send the plan"}</p>
      {!hasGoals && (
        <p className="text-[13px] text-nq-ink2">
          You need at least one goal in progress (not a draft) before you can send it.
        </p>
      )}
      <label className="flex cursor-pointer items-start gap-2.5 text-sm">
        <input
          type="checkbox"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
          className="mt-0.5 size-4 shrink-0 cursor-pointer accent-nq-acc"
        />
        <span>{STATEMENT}</span>
      </label>
      <SignatureBox onChange={setSignature} disabled={pending} />
      <FormError message={error} />
      <Button
        type="button"
        disabled={pending || !hasGoals || !agreed || !signature}
        onClick={() => run(() => sendAgreement(planId, signature))}
      >
        {pending ? "Sending..." : coordinator ? `Sign and send to ${coordinator}` : "Sign and send"}
      </Button>
    </div>
  );
}

function DecidePanel({ planId, blocked }: { planId: string; blocked: boolean }) {
  const [agreed, setAgreed] = useState(false);
  const [signature, setSignature] = useState<string | null>(null);
  const [comment, setComment] = useState("");
  const { pending, error, run } = useAction();
  return (
    <div className="space-y-3 rounded-[14px] border border-nq-line bg-white px-5 py-4">
      <p className="font-medium">Your decision</p>
      <label className="flex cursor-pointer items-start gap-2.5 text-sm">
        <input
          type="checkbox"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
          className="mt-0.5 size-4 shrink-0 cursor-pointer accent-nq-acc"
        />
        <span>{STATEMENT}</span>
      </label>
      <SignatureBox label="Draw your signature to accept" onChange={setSignature} disabled={pending} />
      <label className="block text-[13px] text-nq-ink2">
        Comment (to request changes or reject)
        <textarea
          value={comment}
          maxLength={2000}
          onChange={(e) => setComment(e.target.value)}
          className={`${textareaClass} mt-1 text-nq-ink`}
        />
      </label>
      <FormError message={error} />
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={() => run(() => decideAgreement(planId, "rejected", comment, null))}
        >
          Reject
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={() => run(() => decideAgreement(planId, "changes_requested", comment, null))}
        >
          Request changes
        </Button>
        <Button
          type="button"
          disabled={pending || blocked || !agreed || !signature}
          onClick={() => run(() => decideAgreement(planId, "approved", comment, signature))}
        >
          {pending ? "Saving..." : "Sign and accept"}
        </Button>
      </div>
    </div>
  );
}
