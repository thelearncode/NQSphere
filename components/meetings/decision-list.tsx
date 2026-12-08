"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { Panel, Pill } from "@/components/app-shell/page-parts";
import { Modal } from "@/components/app-shell/modal";
import { Notice } from "@/components/app-shell/form-parts";
import { DataList, type ListRow } from "@/components/list/data-list";
import { DecisionButton, DecisionForm, DeleteDraftButton, type DecisionOptions } from "@/components/meetings/decision-form";
import { HOW_ICONS } from "@/components/meetings/how-icons";
import type { DecisionInput } from "@/lib/meetings/actions";
import { BASE_PATH, HOWS, type How } from "@/lib/meetings/types";

// The one list of decisions, wherever they were made (docs/base-reuniones.md). The search box looks in what was
// decided, why, the notes and the pasted email.

export type DecisionRow = {
  id: string;
  number: string;
  title: string;
  why: string;
  topic: string;
  how: How;
  /** YYYY-MM-DD. */
  date: string | null;
  dateText: string;
  by: string;
  status: { label: string; tone: "ok" | "warn" | "neutral" };
  confidential: boolean;
  /** More words the search looks in. */
  also: string;
  /** An unfinished one opens its form instead of a page. */
  draft: Partial<DecisionInput> | null;
};

export function DecisionList({ rows, options }: { rows: DecisionRow[]; options: DecisionOptions }) {
  const router = useRouter();
  const [draft, setDraft] = useState<DecisionRow | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const list: ListRow[] = rows.map((r) => {
    const Icon = HOW_ICONS[r.how];
    return {
      id: r.id,
      onClick: () => (r.draft ? setDraft(r) : router.push(`${BASE_PATH}/decisions/${r.id}`)),
      cells: {
        number: { value: r.number, show: <span className="whitespace-nowrap text-nq-ink3">{r.number || "—"}</span> },
        title: {
          value: r.title,
          also: `${r.why} ${r.also}`,
          show: (
            <div className="max-w-xl">
              <p className="font-medium">
                {r.confidential && <Lock className="mr-1.5 inline size-3.5 text-nq-ink3" strokeWidth={1.75} aria-label="Confidential" />}
                {r.title}
              </p>
              <p className="mt-0.5 line-clamp-2 text-[12.5px] text-nq-ink3">{r.why}</p>
            </div>
          ),
        },
        topic: { value: r.topic },
        how: {
          value: HOWS[r.how],
          show: (
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <Icon className="size-4 text-nq-ink2" strokeWidth={1.75} />
              {HOWS[r.how]}
            </span>
          ),
        },
        date: { value: r.date, show: r.date ? r.dateText : <span className="text-nq-ink3">—</span> },
        by: { value: r.by },
        status: { value: r.status.label, show: <Pill tone={r.status.tone}>{r.status.label}</Pill> },
      },
    };
  });

  return (
    <>
      <Notice message={notice} onClose={() => setNotice(null)} />
      <div className="mb-4 flex justify-end">
        <DecisionButton options={options} label="Record a decision" onSaved={setNotice} />
      </div>
      <Panel className="px-0 py-0">
        <DataList
          id="decisions"
          noun={["decision", "decisions"]}
          empty="No decisions yet. Record the first one: from a meeting, an email or a phone call."
          columns={[
            { key: "number", label: "No.", className: "w-24" },
            { key: "title", label: "Decision and why" },
            { key: "topic", label: "Topic" },
            { key: "how", label: "How" },
            { key: "date", label: "Date", type: "date" },
            { key: "by", label: "Decided by" },
            { key: "status", label: "Status" },
          ]}
          rows={list}
        />
      </Panel>
      <Modal open={draft !== null} onClose={() => setDraft(null)} title="Finish this decision" reading>
        {draft && (
          <>
            <div className="mb-2 flex justify-end">
              <DeleteDraftButton id={draft.id} onDone={() => setDraft(null)} />
            </div>
            <DecisionForm
              options={options}
              initial={draft.draft ?? undefined}
              onDone={(message) => {
                setDraft(null);
                setNotice(message);
              }}
            />
          </>
        )}
      </Modal>
    </>
  );
}
