"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Panel, Pill } from "@/components/app-shell/page-parts";
import { FormError, Notice, textareaClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { DataList } from "@/components/list/data-list";
import { addNote, confirmRead, dismissNote } from "@/lib/policies/actions";
import { NOTE_MAX } from "@/lib/policies/types";

// Next to the text of a policy: "I have read it", the notes for the next review and who has read it.

export function ReadCard({ versionId, effective }: { versionId: string; effective: string }) {
  const [done, setDone] = useState<string | null>(null);
  const { pending, error, run } = useAction();
  if (done) return <Notice message={done} onClose={() => setDone(null)} />;
  return (
    <Panel className="mb-4">
      <p className="font-medium">Have you read it?</p>
      <p className="mb-3 mt-1 text-[13px] text-nq-ink3">You are asked to confirm this version, in force from {effective}.</p>
      <FormError message={error} />
      <Button size="sm" disabled={pending} onClick={() => run(() => confirmRead(versionId), setDone)}>
        <Check />I have read it
      </Button>
    </Panel>
  );
}

export type NoteRow = { id: string; note: string; by: string; when: string; status: "pending" | "done" | "dismissed"; version: number | null };

export function NotesPanel({ policyId, notes, manages }: { policyId: string; notes: NoteRow[]; manages: boolean }) {
  const [text, setText] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const { pending, error, run } = useAction();
  // Who manages sees what is still to do; the others see their own, with what happened to each.
  const shown = manages ? notes.filter((n) => n.status === "pending") : notes;

  return (
    <Panel className="mb-4">
      <p className="mb-2.5 font-medium">{manages ? "Notes for the next review" : "Suggest a change"}</p>
      <Notice message={notice} onClose={() => setNotice(null)} />
      {shown.map((n) => (
        <div key={n.id} className="mb-2 rounded-lg border border-nq-line px-3 py-2 text-[13px]">
          <p className="whitespace-pre-line">{n.note}</p>
          <p className="mt-1 flex items-center justify-between gap-2 text-xs text-nq-ink3">
            <span>{manages ? `${n.by} · ${n.when}` : n.when}</span>
            {manages ? (
              <button type="button" className="text-nq-acc hover:underline" disabled={pending} onClick={() => run(() => dismissNote(n.id), setNotice)}>
                Dismiss
              </button>
            ) : (
              <Pill tone={n.status === "done" ? "ok" : "neutral"}>
                {n.status === "done" ? `In version ${n.version}` : n.status === "dismissed" ? "Not taken" : "Waiting for review"}
              </Pill>
            )}
          </p>
        </div>
      ))}
      <textarea
        aria-label="Note"
        className={textareaClass}
        maxLength={NOTE_MAX}
        placeholder={manages ? "Something to change next time..." : "What would you change, and why?"}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <FormError message={error} />
      <Button
        className="mt-2"
        size="sm"
        variant="outline"
        disabled={pending || !text.trim()}
        onClick={() =>
          run(
            () => addNote(policyId, text),
            (m) => {
              setText("");
              setNotice(m);
            },
          )
        }
      >
        {manages ? "Add note" : "Send"}
      </Button>
    </Panel>
  );
}

export type ReaderRow = { id: string; name: string; date: string | null; dateText: string };

export function ReadersPanel({ readers }: { readers: ReaderRow[] }) {
  const read = readers.filter((r) => r.date).length;
  return (
    <details className="rounded-[14px] border border-nq-line bg-white">
      <summary className="cursor-pointer px-5 py-3.5 text-sm font-medium">
        Read by {read} of {readers.length}
      </summary>
      <DataList
        id="policy-readers"
        search={false}
        noun={["person", "people"]}
        empty="Nobody in the team yet."
        columns={[
          { key: "name", label: "Name" },
          { key: "date", label: "Read on", type: "date" },
        ]}
        rows={readers.map((r) => ({
          id: r.id,
          cells: {
            name: { value: r.name },
            date: { value: r.date, show: r.date ? r.dateText : <span className="text-nq-ink3">Not yet</span> },
          },
        }))}
      />
    </details>
  );
}
