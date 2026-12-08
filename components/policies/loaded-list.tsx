"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/app-shell/modal";
import { Panel } from "@/components/app-shell/page-parts";
import { FormError, Notice } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { DataList, type ListRow } from "@/components/list/data-list";
import { PolicyText } from "@/components/policies/policy-text";
import { loadedText, unloadPolicies } from "@/lib/policies/actions";
import type { Part } from "@/lib/policies/types";

export type LoadedRow = { id: string; kind: string; number: string; title: string; version: number | null; archived: boolean };

/** What the service already has, as NQSphere sees it while preparing it: read it, or take the load away and do it again. */
export function LoadedList({ serviceId, items }: { serviceId: string; items: LoadedRow[] }) {
  const [preview, setPreview] = useState<{ title: string; parts: Part[] } | null>(null);
  const [asking, setAsking] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [readError, setReadError] = useState<string | null>(null);
  const { pending, error, run } = useAction();

  async function open(item: LoadedRow) {
    setReadError(null);
    const parts = await loadedText(serviceId, item.id);
    if ("error" in parts) return setReadError(parts.error);
    setPreview({ title: `${item.number} ${item.title}`.trim(), parts });
  }

  const rows: ListRow[] = items.map((p) => ({
    id: p.id,
    onClick: () => void open(p),
    cells: {
      kind: { value: p.kind === "opening" ? "Opening page" : "Policy" },
      number: { value: p.number },
      title: { value: p.title, show: <span className="font-medium">{p.title}</span> },
      version: { value: p.version, show: p.version ?? <span className="text-nq-ink3">—</span> },
      state: { value: p.archived ? "Archived" : p.version ? "Published" : "Empty or draft" },
    },
  }));

  return (
    <div>
      <Notice message={notice} onClose={() => setNotice(null)} />
      <FormError message={error ?? readError} />
      <Panel className="px-0 py-0">
        <DataList
          id="policy-loaded"
          noun={["line", "lines"]}
          empty="Nothing loaded yet."
          columns={[
            { key: "kind", label: "Type" },
            { key: "number", label: "Number", className: "w-24" },
            { key: "title", label: "Title" },
            { key: "version", label: "Version", type: "number" },
            { key: "state", label: "State" },
          ]}
          rows={rows}
          actions={
            items.some((i) => i.version === 1) && (
              <Button size="sm" variant="outline" onClick={() => setAsking(true)}>
                Remove what was loaded
              </Button>
            )
          }
        />
      </Panel>
      <Modal open={asking} onClose={() => setAsking(false)} title="Remove what was loaded">
        <p className="text-sm">
          Every policy and opening page that is still as it was loaded (version 1, no notes, nobody has confirmed it) is deleted, so you
          can load the Word again. This can&apos;t be undone.
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setAsking(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            disabled={pending}
            onClick={() =>
              run(
                () => unloadPolicies(serviceId),
                (m) => {
                  setNotice(m);
                  setAsking(false);
                },
              )
            }
          >
            Remove
          </Button>
        </div>
      </Modal>
      <Modal open={preview !== null} onClose={() => setPreview(null)} title={preview?.title ?? ""} wide>
        <PolicyText parts={preview?.parts ?? []} />
      </Modal>
    </div>
  );
}
