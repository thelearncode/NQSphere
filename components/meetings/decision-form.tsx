"use client";

import { useState } from "react";
import { Bell, CheckSquare, FileText, Lock, Plus, Trash2, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/app-shell/modal";
import { Field, FormError, selectClass, textareaClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { Chip, PeoplePicker } from "@/components/meetings/people-picker";
import { FilesField } from "@/components/meetings/files-field";
import { HOW_ICONS } from "@/components/meetings/how-icons";
import { deleteDraft, saveDecision, type DecisionInput } from "@/lib/meetings/actions";
import { EVIDENCE_MAX, HOWS, TITLE_MAX, TOPICS, WHY_MAX, type ActionDraft, type How, type TeamPerson } from "@/lib/meetings/types";

// Record a decision, wherever it was made (docs/base-reuniones.md). ONE form: the button of the list, an unfinished one,
// "Replace with a new decision" and the + Decision of the minutes all open this.

/** What the form needs to offer, read once by the page. */
export type DecisionOptions = {
  serviceId: string;
  meId: string;
  today: string;
  team: TeamPerson[];
  policies: { id: string; label: string }[];
  meetings: { id: string; label: string; heldOn: string }[];
};

const EVIDENCE_LABEL: Record<How, string> = {
  meeting: "Notes (optional)",
  email: "The email: paste it here",
  phone: "What was said",
  person: "What was said",
  message: "The messages",
};

function blank(options: DecisionOptions): DecisionInput {
  return {
    title: "",
    why: "",
    how: "phone",
    topic: "",
    decidedOn: options.today,
    decidedBy: options.team.some((p) => p.id === options.meId) ? options.meId : "",
    people: [],
    evidence: "",
    files: [],
    aboutId: "",
    policyId: "",
    reviewOn: "",
    confidential: false,
    replaces: "",
    meetingId: "",
    itemId: "",
    actions: [],
    draft: false,
    sendEmail: false,
  };
}

/** A field opened with its button: it can be taken off again (Irene, 13/12/2026), and what it held goes with it. */
function Optional({ label, onRemove, children }: { label: string; onRemove: () => void; children: React.ReactNode }) {
  return (
    <div className="relative">
      <button type="button" aria-label={`Remove ${label}`} className="absolute right-0 top-0 text-xs text-nq-acc hover:underline" onClick={onRemove}>
        Remove
      </button>
      {children}
    </div>
  );
}

export function DecisionForm({
  options,
  initial,
  fromMinutes,
  onDone,
}: {
  options: DecisionOptions;
  initial?: Partial<DecisionInput>;
  /** Opened under an agenda item: how, when and which meeting are already known. */
  fromMinutes?: boolean;
  onDone: (message: string) => void;
}) {
  const [d, setD] = useState<DecisionInput>(() => ({ ...blank(options), ...initial }));
  const [extra, setExtra] = useState({
    person: Boolean(initial?.aboutId),
    policy: Boolean(initial?.policyId),
    review: Boolean(initial?.reviewOn),
  });
  const [other, setOther] = useState("");
  const { pending, error, setError, run } = useAction();
  const set = (change: Partial<DecisionInput>) => setD((x) => ({ ...x, ...change }));
  const takeOff = (field: keyof typeof extra, empty: Partial<DecisionInput>) => {
    set(empty);
    setExtra((x) => ({ ...x, [field]: false }));
  };

  const talked = d.how === "phone" || d.how === "person" || d.how === "message";
  const canEmail = talked && d.people.some((p) => p.id && p.id !== options.meId);
  const save = (draft: boolean) => run(() => saveDecision({ ...d, draft, sendEmail: canEmail && d.sendEmail }), onDone);
  const setAction = (i: number, change: Partial<ActionDraft>) =>
    set({ actions: d.actions.map((a, n) => (n === i ? { ...a, ...change } : a)) });

  return (
    <div className="space-y-3">
      {!fromMinutes && (
        <div>
          <p className="mb-1.5 text-[13px] text-nq-ink2">How was it decided?</p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {(Object.keys(HOWS) as How[]).map((how) => {
              const Icon = HOW_ICONS[how];
              return (
                <button
                  key={how}
                  type="button"
                  aria-pressed={d.how === how}
                  onClick={() => set({ how, meetingId: how === "meeting" ? d.meetingId : "" })}
                  className={cn(
                    "flex flex-col items-center gap-1 rounded-[10px] border px-1 py-2 text-[12.5px]",
                    d.how === how ? "border-nq-acc bg-nq-accbg font-medium text-nq-acc" : "border-nq-line2 text-nq-ink2 hover:bg-nq-hover",
                  )}
                >
                  <Icon className="size-5" strokeWidth={1.75} />
                  {HOWS[how]}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <Field label="What was decided *" htmlFor="dec-title">
        <Input id="dec-title" value={d.title} maxLength={TITLE_MAX} placeholder="One sentence" onChange={(e) => set({ title: e.target.value })} />
      </Field>
      <Field label="Why *" htmlFor="dec-why">
        <textarea
          id="dec-why"
          className={textareaClass}
          value={d.why}
          maxLength={WHY_MAX}
          placeholder="What made you decide this"
          onChange={(e) => set({ why: e.target.value })}
        />
      </Field>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Decided on *" htmlFor="dec-on">
          <Input id="dec-on" type="date" value={d.decidedOn} onChange={(e) => set({ decidedOn: e.target.value })} />
        </Field>
        <Field label="Decided by *" htmlFor="dec-by">
          <select id="dec-by" className={selectClass} value={d.decidedBy} onChange={(e) => set({ decidedBy: e.target.value })}>
            <option value="">Choose…</option>
            {options.team.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Topic *" htmlFor="dec-topic">
          <select id="dec-topic" className={selectClass} value={d.topic} onChange={(e) => set({ topic: e.target.value })}>
            <option value="">Choose…</option>
            {TOPICS.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </Field>
      </div>

      {d.how === "meeting" && !fromMinutes && (
        <Field label="Which meeting" htmlFor="dec-meeting" hint="While you write the minutes, add the decision under its agenda item.">
          <select
            id="dec-meeting"
            className={selectClass}
            value={d.meetingId}
            onChange={(e) => {
              const m = options.meetings.find((x) => x.id === e.target.value);
              set({ meetingId: e.target.value, ...(m ? { decidedOn: m.heldOn } : {}) });
            }}
          >
            <option value="">A meeting that is not in NQSphere</option>
            {options.meetings.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </Field>
      )}

      {d.how !== "meeting" && (
        <Field label={d.how === "email" ? "Who it was with" : "Who was there"} htmlFor="dec-people">
          {d.people.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {d.people.map((p, i) => (
                <Chip key={`${p.id}-${i}`} label={p.name} onRemove={() => set({ people: d.people.filter((_, n) => n !== i) })} />
              ))}
            </div>
          )}
          <div className="grid gap-2 sm:grid-cols-2">
            <select
              id="dec-people"
              className={selectClass}
              value=""
              onChange={(e) => {
                const p = options.team.find((x) => x.id === e.target.value);
                if (p) set({ people: [...d.people, { id: p.id, name: p.name }] });
              }}
            >
              <option value="">Add someone of the team…</option>
              {options.team
                .filter((p) => !d.people.some((x) => x.id === p.id))
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
            </select>
            <div className="flex gap-2">
              <Input aria-label="Someone else" placeholder="Someone else (a name)" value={other} maxLength={120} onChange={(e) => setOther(e.target.value)} />
              <Button
                type="button"
                variant="outline"
                disabled={!other.trim()}
                onClick={() => {
                  set({ people: [...d.people, { id: null, name: other.trim() }] });
                  setOther("");
                }}
              >
                Add
              </Button>
            </div>
          </div>
        </Field>
      )}

      <Field label={EVIDENCE_LABEL[d.how]} htmlFor="dec-evidence">
        <textarea
          id="dec-evidence"
          className={textareaClass}
          value={d.evidence}
          maxLength={EVIDENCE_MAX}
          onChange={(e) => set({ evidence: e.target.value })}
        />
        <FilesField serviceId={options.serviceId} files={d.files} onChange={(files) => set({ files })} onError={setError} />
      </Field>

      {canEmail && (
        <label className="flex items-start gap-2 text-[13px]">
          <input type="checkbox" className="mt-0.5 size-4" checked={d.sendEmail} onChange={(e) => set({ sendEmail: e.target.checked })} />
          <span>
            Email them what was agreed
            <span className="block text-xs text-nq-ink3">They get what was decided and why, not your notes. It stays written here.</span>
          </span>
        </label>
      )}

      {d.actions.map((a, i) => (
        <div key={i} className="space-y-2 rounded-lg bg-nq-accbg/50 p-3">
          <div className="flex gap-2">
            <Input aria-label="Action" placeholder="What has to be done" value={a.title} onChange={(e) => setAction(i, { title: e.target.value })} />
            <Button type="button" variant="ghost" size="sm" aria-label="Remove this action" onClick={() => set({ actions: d.actions.filter((_, n) => n !== i) })}>
              <Trash2 />
            </Button>
          </div>
          <div className="grid items-end gap-2 sm:grid-cols-[1fr_170px]">
            <PeoplePicker id={`dec-who-${i}`} team={options.team} value={a.assignees} onChange={(assignees) => setAction(i, { assignees })} placeholder="Who does it…" />
            <Input aria-label="Due date" type="date" value={a.due} onChange={(e) => setAction(i, { due: e.target.value })} />
          </div>
        </div>
      ))}

      {extra.person && (
        <Optional label="the person" onRemove={() => takeOff("person", { aboutId: "" })}>
          <Field label="About this person" htmlFor="dec-about">
            <select id="dec-about" className={selectClass} value={d.aboutId} onChange={(e) => set({ aboutId: e.target.value })}>
              <option value="">Nobody</option>
              {options.team.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </Field>
        </Optional>
      )}
      {extra.policy && (
        <Optional label="the policy" onRemove={() => takeOff("policy", { policyId: "" })}>
          <Field label="About this policy" htmlFor="dec-policy">
            <select id="dec-policy" className={selectClass} value={d.policyId} onChange={(e) => set({ policyId: e.target.value })}>
              <option value="">None</option>
              {options.policies.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </Field>
        </Optional>
      )}
      {extra.review && (
        <Optional label="the review date" onRemove={() => takeOff("review", { reviewOn: "" })}>
          <Field label="Look at it again on" htmlFor="dec-review" hint="It comes back to your To do that day.">
            <Input id="dec-review" type="date" value={d.reviewOn} onChange={(e) => set({ reviewOn: e.target.value })} />
          </Field>
        </Optional>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" variant="outline" onClick={() => set({ actions: [...d.actions, { title: "", assignees: [], due: "" }] })}>
          <CheckSquare />
          Add an action
        </Button>
        {!extra.person && (
          <Button type="button" size="sm" variant="outline" onClick={() => setExtra({ ...extra, person: true })}>
            <User />
            About a person
          </Button>
        )}
        {!extra.policy && options.policies.length > 0 && (
          <Button type="button" size="sm" variant="outline" onClick={() => setExtra({ ...extra, policy: true })}>
            <FileText />
            About a policy
          </Button>
        )}
        {!extra.review && (
          <Button type="button" size="sm" variant="outline" onClick={() => setExtra({ ...extra, review: true })}>
            <Bell />
            Review date
          </Button>
        )}
        <label className="ml-1 inline-flex items-center gap-1.5 text-[13px]">
          <input type="checkbox" className="size-4" checked={d.confidential} onChange={(e) => set({ confidential: e.target.checked })} />
          <Lock className="size-3.5 text-nq-ink3" strokeWidth={1.75} />
          Confidential
        </label>
      </div>

      <FormError message={error} />
      <div className="flex justify-between gap-2 pt-1">
        {fromMinutes ? (
          <span />
        ) : (
          <Button type="button" variant="outline" disabled={pending} onClick={() => save(true)}>
            Finish later
          </Button>
        )}
        <Button type="button" disabled={pending} onClick={() => save(false)}>
          {pending ? "Saving…" : "Save decision"}
        </Button>
      </div>
    </div>
  );
}

/** A button that opens the form in its window. */
export function DecisionButton({
  options,
  label,
  title = "Record a decision",
  initial,
  fromMinutes,
  variant = "default",
  icon,
  onSaved,
}: {
  options: DecisionOptions;
  label: string;
  title?: string;
  initial?: Partial<DecisionInput>;
  fromMinutes?: boolean;
  variant?: "default" | "outline" | "ghost";
  icon?: React.ReactNode;
  onSaved?: (message: string) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" size="sm" variant={variant} onClick={() => setOpen(true)}>
        {icon ?? <Plus />}
        {label}
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title={title} reading>
        <DecisionForm
          options={options}
          initial={initial}
          fromMinutes={fromMinutes}
          onDone={(message) => {
            setOpen(false);
            onSaved?.(message);
          }}
        />
      </Modal>
    </>
  );
}

/** Throws away an unfinished one. */
export function DeleteDraftButton({ id, onDone }: { id: string; onDone: () => void }) {
  const { pending, error, run } = useAction();
  return (
    <>
      <FormError message={error} />
      <Button type="button" size="sm" variant="ghost" disabled={pending} onClick={() => run(() => deleteDraft(id), onDone)}>
        <Trash2 />
        Delete
      </Button>
    </>
  );
}
