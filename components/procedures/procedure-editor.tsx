"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, MessageSquareWarning, Pencil, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/app-shell/modal";
import { Field, FormError, Notice, textareaClass } from "@/components/app-shell/form-parts";
import { Panel, Pill } from "@/components/app-shell/page-parts";
import { NewTicketWindow } from "@/components/helpdesk/new-ticket-window";
import { RoleTicks } from "@/components/procedures/access-window";
import { WithDiagram } from "@/components/procedures/procedure-diagram";
import { StepBody } from "@/components/procedures/procedure-text";
import { discardProcedureDraft, publishProcedure, saveProcedure } from "@/lib/procedures/actions";
import type { RoleOption } from "@/lib/procedures/read";
import {
  AREA_MAX,
  EMPTY_WORDS,
  INTRO_MAX,
  LINE_MAX,
  NOTE_MAX,
  changedByService,
  flowOf,
  sameWords,
  TITLE_MAX,
  wordsOf,
  type Content,
  type Guide,
  type Step,
  type Words,
} from "@/lib/procedures/types";
import { APP_PROBLEM_TYPE, type Family, type HdType } from "@/lib/helpdesk/types";

// The one editor of a procedure (docs/base-procedimientos.md): the first version, a later change, one written by hand,
// and what the app changed since the last version, which is decided here, step by step, before publishing.

type Row = Step & { uid: number };

export type EditorProps = {
  /** Where these screens live (lib/procedures/scope.ts). */
  base: string;
  /** Only when NQSphere writes the procedure of a service. */
  serviceId?: string;
  serviceName: string;
  id: string | null;
  appKey: string | null;
  /** The guide of the app, for the flow of its diagram; null for a procedure of the service. */
  guide: Guide | null;
  initialTitle: string;
  initialArea: string;
  content: Content;
  /** What the team reads today; null before the first version. */
  published: Content | null;
  /** The words of the app today, by step; null for a procedure of the service. */
  current: Record<string, Words> | null;
  initialRoles: string[];
  roleOptions: RoleOption[];
  nextVersion: number;
  initialReview: string;
  hasDraft: boolean;
  helpdesk: { types: HdType[]; families: Family[]; serviceId: string } | null;
};

export function ProcedureEditor(props: EditorProps) {
  // Next keeps a page it leaves, with what was typed. Once the work is saved or thrown away from here, the editor starts
  // again, so "New procedure" opens empty and a discarded draft does not come back.
  const [round, setRound] = useState(0);
  return <Editor key={round} {...props} onLeave={() => setRound((n) => n + 1)} />;
}

function Editor(props: EditorProps & { onLeave: () => void }) {
  const { appKey, current, published, nextVersion, roleOptions, helpdesk, base, serviceId } = props;
  const platform = serviceId !== undefined;
  const router = useRouter();
  const [id, setId] = useState(props.id);
  const [title, setTitle] = useState(props.initialTitle);
  const [area, setArea] = useState(props.initialArea);
  const [intro, setIntro] = useState(props.content.intro);
  const [steps, setSteps] = useState<Row[]>(() => props.content.steps.map((s, i) => ({ ...s, uid: i })));
  const [roles, setRoles] = useState(props.initialRoles);
  const nextUid = useRef(props.content.steps.length);
  /** The step being written, as it was before, to cancel. */
  const [editing, setEditing] = useState<{ uid: number; before: Row | null } | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const [note, setNote] = useState("");
  const [review, setReview] = useState(props.initialReview);
  const [wrong, setWrong] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const change = (uid: number, patch: Partial<Step>) => setSteps((list) => list.map((s) => (s.uid === uid ? { ...s, ...patch } : s)));
  const remove = (uid: number) => {
    setSteps((list) => list.filter((s) => s.uid !== uid));
    if (editing?.uid === uid) setEditing(null);
  };
  const addAt = (position: number) => {
    const uid = nextUid.current++;
    setSteps((list) => [...list.slice(0, position), { uid, app: null, base: null, own: EMPTY_WORDS, hidden: false }, ...list.slice(position)]);
    setEditing({ uid, before: null });
  };
  const move = (position: number, by: -1 | 1) =>
    setSteps((list) => {
      const next = [...list];
      [next[position], next[position + by]] = [next[position + by], next[position]];
      return next;
    });

  /** What the app did to a step since it was written. */
  function news(s: Row): "gone" | "decide" | "changed" | "new" | null {
    if (!s.app || !current) return null;
    const now = current[s.app];
    if (!now) return "gone";
    if (s.own && s.base && !sameWords(s.base, now)) return "decide";
    if (!published) return null;
    const before = published.steps.find((p) => p.app === s.app);
    if (!before) return "new";
    return before.base && !sameWords(before.base, now) ? "changed" : null;
  }
  // The diagram of what is written now, as it will be read: without the hidden steps.
  const drawn = steps.filter((s) => !s.hidden && wordsOf(s).title);
  const flow = flowOf(props.guide, drawn.map((s) => s.app));
  const waiting = steps.filter((s) => ["gone", "decide"].includes(news(s) ?? "")).length;

  /**
   * What NQSphere publishes is its text for the service, so it is remembered step by step; a step the service had
   * written or rewritten, and NQSphere leaves as it was, stays the service's.
   */
  const marked = (s: Row) => {
    const { app, base: words, own, hidden } = s;
    const step = { app, base: words, own, hidden };
    if (!platform) return s.nq ? { ...step, nq: s.nq } : step;
    const was = props.content.steps[s.uid];
    const theirs = published !== null && was !== undefined && changedByService(was) && sameWords(wordsOf(was), wordsOf(s));
    const nq = theirs ? was.nq : wordsOf(s);
    return nq ? { ...step, nq } : step;
  };

  /** Where the text of a step of the app comes from, as the person reading the editor sees it. */
  const origin = (s: Row) => {
    const service = published !== null && changedByService(s);
    if (platform) {
      if (service) return { label: s.app ? "Changed by the service" : "Added by the service", own: true };
      if (!s.app) return { label: "Added by you", own: true };
      return s.own ? { label: "Changed by you", own: true } : { label: "From the app", own: false };
    }
    if (!s.app && !s.nq) return { label: "Added by you", own: true };
    const changed = s.nq ? !sameWords(wordsOf(s), s.nq) : Boolean(s.own);
    return changed ? { label: "Changed by you", own: true } : { label: "From NQSphere", own: false };
  };

  const input = () => ({
    serviceId,
    id,
    appKey,
    title,
    area,
    roles,
    content: { intro, steps: steps.map(marked) },
  });

  const save = () =>
    start(async () => {
      setError(null);
      setNotice(null);
      const result = await saveProcedure(input());
      if ("error" in result) return setError(result.error);
      // A new one has its own address from now on.
      if (!props.id && !appKey) {
        props.onLeave();
        return router.replace(`${base}/${result.id}/edit`);
      }
      setId(result.id);
      setNotice(published ? "Draft saved. The team still sees the published version." : "Draft saved. The team does not see it yet.");
    });

  const publish = () =>
    start(async () => {
      setError(null);
      const result = await publishProcedure({ ...input(), note, reviewDate: appKey ? "" : review });
      if ("error" in result) return setError(result.error);
      setPublishing(false);
      if (!props.id && !appKey) props.onLeave();
      router.push(`${base}/${appKey ?? result.id}`);
    });

  const discard = () =>
    start(async () => {
      setError(null);
      const result = await discardProcedureDraft(id!, serviceId);
      if (result.error !== undefined) return setError(result.error);
      setDiscarding(false);
      props.onLeave();
      router.push(base);
    });

  const adder = (position: number) => (
    <div className="flex justify-center py-1.5">
      <Button type="button" size="sm" variant="ghost" className="text-nq-acc" disabled={editing !== null} onClick={() => addAt(position)}>
        <Plus />
        {appKey && !platform ? "Add your step here" : "Add a step"}
      </Button>
    </div>
  );

  return (
    <>
      <Notice message={notice} onClose={() => setNotice(null)} />
      <div className="mb-4 flex flex-wrap items-center justify-end gap-2">
        {waiting > 0 && (
          <span className="text-[13px] text-nq-warn">
            {waiting === 1 ? "1 step waits" : `${waiting} steps wait`} for your choice before publishing.
          </span>
        )}
        {props.hasDraft && id && (
          <Button size="sm" variant="ghost" disabled={pending} onClick={() => setDiscarding(true)}>
            Discard the draft
          </Button>
        )}
        <Button size="sm" variant="outline" disabled={pending} onClick={save}>
          {pending ? "Saving..." : "Save draft"}
        </Button>
        <Button
          size="sm"
          disabled={pending || waiting > 0 || editing !== null}
          onClick={() => {
            setError(null);
            setPublishing(true);
          }}
        >
          Publish version {nextVersion}...
        </Button>
      </div>
      {!publishing && !discarding && <FormError message={error} />}

      <WithDiagram steps={drawn.map(wordsOf)} flow={flow}>
        <Panel className="mb-4 space-y-3">
          {!appKey && (
            <div className="flex flex-wrap gap-3">
              <Field label="Name" htmlFor="pr-title" className="min-w-[240px] flex-1">
                <Input id="pr-title" value={title} maxLength={TITLE_MAX} onChange={(e) => setTitle(e.target.value)} />
              </Field>
              <Field label="Area" htmlFor="pr-area" className="w-56">
                <Input id="pr-area" value={area} maxLength={AREA_MAX} onChange={(e) => setArea(e.target.value)} />
              </Field>
            </div>
          )}
          <Field label="What it is about" htmlFor="pr-intro">
            <textarea id="pr-intro" className={textareaClass} maxLength={INTRO_MAX} value={intro} onChange={(e) => setIntro(e.target.value)} />
          </Field>
          <div>
            <p className="mb-1.5 text-[13px] text-nq-ink2">Who can see it</p>
            <RoleTicks options={roleOptions} value={roles} onChange={setRoles} />
            <p className="mt-1 text-xs text-nq-ink3">
              {platform ? `${props.serviceName} gets it when you publish.` : "Saved with the draft or when you publish."}
            </p>
          </div>
        </Panel>

        {adder(0)}
        {steps.map((s, i) => {
          const what = news(s);
          const words = wordsOf(s);
          const now = s.app && current ? current[s.app] : undefined;
          const before = published?.steps.find((p) => p.app && p.app === s.app)?.base;
          const writing = editing?.uid === s.uid;
          // The words "Back to..." returns to: the app's for NQSphere, the published ones of NQSphere for the service.
          const back = platform ? now : s.nq;
          const from = origin(s);
          const number = steps.slice(0, i + 1).filter((x) => !x.hidden).length;
          return (
            <div key={s.uid}>
              <Panel className={cn("flex gap-3", s.hidden && "bg-nq-page")}>
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-nq-accbg text-xs font-medium text-nq-acc">
                  {s.hidden ? "–" : number}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="flex flex-wrap items-center gap-2 font-medium">
                      {words.title || "New step"}
                      {appKey && <Pill tone={from.own ? "accent" : "neutral"}>{from.label}</Pill>}
                      {s.hidden && <Pill>Hidden from the team</Pill>}
                      {what === "new" && <Pill tone="warn">New in the app</Pill>}
                      {what === "changed" && <Pill tone="warn">Changed in the app</Pill>}
                      {what === "decide" && <Pill tone="warn">Changed in the app: choose</Pill>}
                      {what === "gone" && <Pill tone="warn">No longer in the app</Pill>}
                    </p>
                    {!writing && (
                      <div className="flex flex-wrap gap-1">
                        <Button size="sm" variant="ghost" disabled={editing !== null} onClick={() => setEditing({ uid: s.uid, before: s })}>
                          <Pencil />
                          Edit
                        </Button>
                        {s.app ? (
                          <>
                            <Button size="sm" variant="ghost" onClick={() => change(s.uid, { hidden: !s.hidden })}>
                              {s.hidden ? "Show" : "We do not do this"}
                            </Button>
                            {helpdesk && (
                              <Button size="sm" variant="ghost" onClick={() => setWrong(`Procedure ${title}: ${words.title}`)}>
                                <MessageSquareWarning />
                                Something is wrong
                              </Button>
                            )}
                          </>
                        ) : (
                          <>
                            <Button size="sm" variant="ghost" aria-label="Move up" disabled={i === 0 || editing !== null} onClick={() => move(i, -1)}>
                              <ArrowUp />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              aria-label="Move down"
                              disabled={i === steps.length - 1 || editing !== null}
                              onClick={() => move(i, 1)}
                            >
                              <ArrowDown />
                            </Button>
                            <Button size="sm" variant="ghost" aria-label="Remove this step" onClick={() => remove(s.uid)}>
                              <Trash2 />
                            </Button>
                          </>
                        )}
                      </div>
                    )}
                  </div>

                  {writing ? (
                    <StepForm
                      uid={s.uid}
                      words={words}
                      fromApp={s.app !== null}
                      onChange={(own) => change(s.uid, { own })}
                      backLabel={platform ? "Back to the app's words" : "Back to NQSphere's words"}
                      onBack={
                        back && s.own && !sameWords(s.own, back)
                          ? () => {
                              if (platform) change(s.uid, { own: null, base: back });
                              else change(s.uid, { own: s.base && sameWords(back, s.base) ? null : back });
                              setEditing(null);
                            }
                          : undefined
                      }
                      onDone={() => {
                        // The same words as the app are not a change of the service.
                        if (s.own && s.base && sameWords({ ...s.own, does: s.own.does.filter((d) => d.trim()) }, s.base)) {
                          change(s.uid, { own: null });
                        }
                        if (!s.app && !s.own?.title && !s.own?.does.some((d) => d.trim())) remove(s.uid);
                        setEditing(null);
                      }}
                      onCancel={() => {
                        if (editing?.before) change(s.uid, editing.before);
                        else remove(s.uid);
                        setEditing(null);
                      }}
                    />
                  ) : (
                    <StepBody step={{ ...words, does: words.does.filter((d) => d.trim()) }} />
                  )}

                  {what === "decide" && now && !writing && (
                    <div className="mt-3 rounded-lg bg-nq-warnbg px-3 py-2.5">
                      <p className="text-xs font-medium text-nq-warn">The app now says:</p>
                      <p className="text-sm font-medium">{now.title}</p>
                      <StepBody step={now} />
                      <div className="mt-2 flex flex-wrap gap-2">
                        <Button size="sm" variant="outline" onClick={() => change(s.uid, { base: now })}>
                          Keep my words
                        </Button>
                        <Button size="sm" onClick={() => change(s.uid, { base: now, own: null })}>
                          Use the new text
                        </Button>
                      </div>
                    </div>
                  )}
                  {what === "changed" && before && !writing && (
                    <details className="mt-2 text-sm text-nq-ink2">
                      <summary className="cursor-pointer text-xs text-nq-acc">What the app said before</summary>
                      <StepBody step={before} />
                    </details>
                  )}
                  {what === "gone" && !writing && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-nq-warnbg px-3 py-2.5">
                      <span className="text-sm">The app no longer has this step.</span>
                      <Button size="sm" onClick={() => remove(s.uid)}>
                        Remove it
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => change(s.uid, { app: null, base: null, own: words })}>
                        Keep it as ours
                      </Button>
                    </div>
                  )}
                </div>
              </Panel>
              {adder(i + 1)}
            </div>
          );
        })}
      </WithDiagram>

      <Modal open={publishing} onClose={() => setPublishing(false)} title={`Publish version ${nextVersion}`}>
        <div className="space-y-3">
          <p className="text-sm">
            {platform ? `${props.serviceName} gets this version; who can see it reads it.` : "The team who can see it reads this version."}
          </p>
          {nextVersion > 1 && (
            <Field label="What changed (optional)" htmlFor="pr-note">
              <textarea id="pr-note" className={textareaClass} maxLength={NOTE_MAX} value={note} onChange={(e) => setNote(e.target.value)} />
            </Field>
          )}
          {!appKey && (
            <Field label="Next review" htmlFor="pr-review" hint="It comes back to your To do before that day.">
              <Input id="pr-review" type="date" value={review} onChange={(e) => setReview(e.target.value)} />
            </Field>
          )}
          <FormError message={error} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setPublishing(false)}>
              Cancel
            </Button>
            <Button disabled={pending} onClick={publish}>
              {pending ? "Publishing..." : "Publish"}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={discarding} onClose={() => setDiscarding(false)} title="Discard the draft">
        <p className="text-sm">
          {published ? "What is written in the draft is lost. The published version stays." : "What is written in the draft is lost."}
        </p>
        <FormError message={error} />
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setDiscarding(false)}>
            Cancel
          </Button>
          <Button disabled={pending} onClick={discard}>
            Discard
          </Button>
        </div>
      </Modal>

      {helpdesk && (
        <NewTicketWindow
          // A new window for each step, with its own subject.
          key={wrong ?? "closed"}
          open={wrong !== null}
          onClose={() => setWrong(null)}
          onCreated={() => {
            setWrong(null);
            setNotice("Ticket sent. You follow the answer in Helpdesk.");
          }}
          types={helpdesk.types}
          families={helpdesk.families}
          serviceId={helpdesk.serviceId}
          isParent={false}
          appProblem={false}
          start={{ typeNames: ["Ask NQSphere", APP_PROBLEM_TYPE], subject: wrong ?? "" }}
        />
      )}
    </>
  );
}

function StepForm({
  uid,
  words,
  fromApp,
  onChange,
  backLabel,
  onBack,
  onDone,
  onCancel,
}: {
  uid: number;
  words: Words;
  fromApp: boolean;
  onChange: (words: Words) => void;
  backLabel: string;
  onBack?: () => void;
  onDone: () => void;
  onCancel: () => void;
}) {
  // The box keeps what is typed as it is typed (empty lines too); the step takes one line each.
  const [lines, setLines] = useState(words.does.join("\n"));
  const set = (patch: Partial<Words>) => onChange({ ...words, ...patch });
  const field = (label: string, key: "title" | "who" | "where" | "then", max: number) => (
    <Field label={label} htmlFor={`st-${uid}-${key}`}>
      <Input id={`st-${uid}-${key}`} value={words[key]} maxLength={max} onChange={(e) => set({ [key]: e.target.value })} />
    </Field>
  );
  return (
    <div className="mt-2 space-y-2.5">
      {field("Step", "title", TITLE_MAX)}
      <Field label="Why (optional)" htmlFor={`st-${uid}-why`}>
        <textarea
          id={`st-${uid}-why`}
          className={textareaClass}
          maxLength={LINE_MAX * 2}
          value={words.why}
          onChange={(e) => set({ why: e.target.value })}
        />
      </Field>
      <div className="grid gap-2.5 sm:grid-cols-2">
        {field("Who", "who", TITLE_MAX)}
        {field("Where", "where", TITLE_MAX)}
      </div>
      <Field label="What you do (one line each)" htmlFor={`st-${uid}-does`}>
        <textarea
          id={`st-${uid}-does`}
          className={cn(textareaClass, "min-h-[110px]")}
          maxLength={LINE_MAX * 10}
          value={lines}
          onChange={(e) => {
            setLines(e.target.value);
            set({ does: e.target.value.split("\n") });
          }}
        />
      </Field>
      {field("Then (optional)", "then", LINE_MAX)}
      {fromApp && <p className="text-xs text-nq-ink3">This changes what people read, not what the app lets each role do.</p>}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={onDone}>
          Done
        </Button>
        <Button size="sm" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        {onBack && (
          <Button size="sm" variant="ghost" onClick={onBack}>
            {backLabel}
          </Button>
        )}
      </div>
    </div>
  );
}
