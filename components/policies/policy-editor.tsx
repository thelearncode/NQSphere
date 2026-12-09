"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/app-shell/modal";
import { Panel } from "@/components/app-shell/page-parts";
import { Field, FormError, Notice, textareaClass } from "@/components/app-shell/form-parts";
import { RichTextEditor } from "@/components/rich-text/rich-text-editor";
import { publishPolicy, saveDraft } from "@/lib/policies/actions";
import { gapsIn } from "@/lib/policies/ai-places";
import { addDays, addYear, CHANGE_MAX, NOTICE_DAYS, NUMBER_MAX, TITLE_MAX, type Part, type PolicyKind } from "@/lib/policies/types";
import { EMPTY_DOC, type RichDoc } from "@/lib/rich-text/doc";

// Writing a policy (docs/base-policies.md): what is saved is the draft of the next version; people keep seeing the
// published one until it is published. The notes ticked are closed by that publication.

export type EditorSection = { s: string | null; t: string; d: RichDoc | null };

export function PolicyEditor({
  serviceId,
  policyId,
  kind,
  initialNumber,
  initialTitle,
  sections,
  nextVersion,
  notes,
  today,
}: {
  serviceId: string;
  policyId: string | null;
  kind: PolicyKind;
  initialNumber: string;
  initialTitle: string;
  sections: EditorSection[];
  nextVersion: number;
  notes: { id: string; note: string; by: string }[];
  today: string;
}) {
  const router = useRouter();
  const [id, setId] = useState(policyId);
  const [number, setNumber] = useState(initialNumber);
  const [title, setTitle] = useState(initialTitle);
  // The editors keep their own text; this is only what to send.
  const docs = useRef(sections.map((s) => s.d ?? EMPTY_DOC));
  const [ticked, setTicked] = useState<Set<string>>(new Set());
  const [publishing, setPublishing] = useState(false);
  const [gaps, setGaps] = useState<string[]>([]);
  const [change, setChange] = useState("");
  const [effective, setEffective] = useState(today);
  const [nextReview, setNextReview] = useState(addYear(today));
  const [askTeam, setAskTeam] = useState(true);
  const [tellFamilies, setTellFamilies] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const earliest = addDays(today, NOTICE_DAYS);

  async function save(): Promise<string | null> {
    const parts: Part[] = sections.map((s, i) => ({ s: s.s, t: s.t, d: docs.current[i] }));
    const result = await saveDraft({ serviceId, policyId: id, kind, number, title, parts });
    if ("error" in result) {
      setError(result.error);
      return null;
    }
    setId(result.id);
    return result.id;
  }

  const onSave = () =>
    start(async () => {
      setError(null);
      setNotice(null);
      const saved = await save();
      if (!saved) return;
      setNotice("Draft saved. People still see the published version.");
      if (!policyId) router.replace(`/governance/policies/${saved}/edit`);
    });

  const onPublish = () =>
    start(async () => {
      setError(null);
      const saved = await save();
      if (!saved) return;
      const result = await publishPolicy({
        policyId: saved,
        effective,
        nextReview,
        changeNote: change,
        askTeam,
        tellFamilies,
        noteIds: [...ticked],
      });
      if (result.error !== undefined) return setError(result.error);
      // What happened (also with the emails) is shown before leaving.
      setNotice(result.ok);
      setPublishing(false);
      setTimeout(() => router.push(`/governance/policies/${saved}`), tellFamilies ? 4000 : 800);
    });

  return (
    <>
      <Notice message={notice} onClose={() => setNotice(null)} />
      <div className="mb-4 flex flex-wrap justify-end gap-2">
        <Button size="sm" variant="outline" disabled={pending} onClick={onSave}>
          {pending ? "Saving..." : "Save draft"}
        </Button>
        <Button
          size="sm"
          disabled={pending}
          onClick={() => {
            setError(null);
            setGaps(gapsIn(docs.current));
            setPublishing(true);
          }}
        >
          Publish...
        </Button>
      </div>
      {!publishing && <FormError message={error} />}

      <div className={notes.length ? "grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]" : ""}>
        <Panel>
          <div className="mb-4 flex flex-wrap gap-3">
            {kind === "policy" && (
              <Field label="Number" htmlFor="number" className="w-28">
                <Input id="number" value={number} maxLength={NUMBER_MAX} onChange={(e) => setNumber(e.target.value)} />
              </Field>
            )}
            <Field label="Title" htmlFor="title" className="min-w-[240px] flex-1">
              <Input id="title" value={title} maxLength={TITLE_MAX} onChange={(e) => setTitle(e.target.value)} />
            </Field>
          </div>
          {sections.map((s, i) => (
            <div key={s.s ?? i} className="mb-4">
              {s.t && <p className="mb-1.5 text-sm font-medium">{s.t}</p>}
              <RichTextEditor
                document
                label={s.t || title || "Text"}
                initial={s.d}
                minHeight={kind === "opening" ? 320 : 90}
                onChange={(json) => {
                  docs.current[i] = json as RichDoc;
                }}
              />
            </div>
          ))}
          {!sections.length && <p className="text-[13px] text-nq-ink3">There are no sections yet. Add them in Policies → Sections.</p>}
        </Panel>
        {notes.length > 0 && (
          <Panel>
            <p className="font-medium">Notes to include</p>
            <p className="mb-3 mt-1 text-[13px] text-nq-ink3">Tick the ones this version answers. They are closed when you publish.</p>
            {notes.map((n) => (
              <label key={n.id} className="mb-2 flex gap-2.5 rounded-lg border border-nq-line px-3 py-2 text-[13px]">
                <input
                  type="checkbox"
                  className="mt-0.5"
                  checked={ticked.has(n.id)}
                  onChange={(e) => {
                    const next = new Set(ticked);
                    if (e.target.checked) next.add(n.id);
                    else next.delete(n.id);
                    setTicked(next);
                  }}
                />
                <span>
                  <span className="whitespace-pre-line">{n.note}</span>
                  <span className="mt-0.5 block text-xs text-nq-ink3">{n.by}</span>
                </span>
              </label>
            ))}
          </Panel>
        )}
      </div>

      <Modal open={publishing} onClose={() => setPublishing(false)} title={`Publish version ${nextVersion}`}>
        <div className="space-y-3">
          {/* A warning, not a stop: a policy may use square brackets on purpose (Irene, 09/12/2026). */}
          {gaps.length > 0 && (
            <div className="rounded-lg bg-nq-warnbg px-3 py-2 text-[13px] text-nq-warn">
              <p className="font-medium">There are [square brackets] still in the text. Fill them in before publishing:</p>
              <ul className="mt-1 list-disc pl-4">
                {gaps.slice(0, 5).map((g, i) => (
                  <li key={i}>{g.length > 90 ? `${g.slice(0, 90)}…]` : g}</li>
                ))}
              </ul>
              {gaps.length > 5 && <p className="mt-1">And {gaps.length - 5} more.</p>}
            </div>
          )}
          {/* A modified policy can't be published without saying what changed (Irene, 08/12/2026). */}
          <Field label={nextVersion > 1 ? "Amendments" : "Amendments (optional)"} htmlFor="change">
            <textarea
              id="change"
              className={textareaClass}
              placeholder="What changed in this version"
              required={nextVersion > 1}
              maxLength={CHANGE_MAX}
              value={change}
              onChange={(e) => setChange(e.target.value)}
            />
          </Field>
          {nextVersion > 1 && !change.trim() && <p className="text-[13px] text-nq-warn">Write the amendments to publish.</p>}
          <Field label="In force from" htmlFor="effective">
            <Input id="effective" type="date" value={effective} onChange={(e) => setEffective(e.target.value)} />
          </Field>
          <Field label="Next review" htmlFor="next">
            <Input id="next" type="date" value={nextReview} onChange={(e) => setNextReview(e.target.value)} />
          </Field>
          <label className="flex gap-2.5 text-sm">
            <input type="checkbox" className="mt-0.5" checked={askTeam} onChange={(e) => setAskTeam(e.target.checked)} />
            Ask the team to confirm they have read it
          </label>
          <label className="flex gap-2.5 text-sm">
            <input type="checkbox" className="mt-0.5" checked={tellFamilies} onChange={(e) => setTellFamilies(e.target.checked)} />
            <span>
              Tell the families (they get an email now)
              {tellFamilies && effective < earliest && (
                <span className="mt-1 block text-[13px] text-nq-warn">
                  Less than {NOTICE_DAYS} days notice. If the change matters to families, choose {earliest.split("-").reverse().join("/")} or
                  later.
                </span>
              )}
            </span>
          </label>
          <FormError message={error} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setPublishing(false)}>
              Cancel
            </Button>
            <Button disabled={pending || (nextVersion > 1 && !change.trim())} onClick={onPublish}>
              {pending ? "Publishing..." : "Publish"}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
