"use client";

import { useEffect, useState } from "react";
import { FileText, Paperclip, X } from "lucide-react";
import { logOpened, setPlanFiles } from "@/lib/care-plans/actions";
import { FILE_ACCEPT, uploadToFolder, type StoredFile } from "@/lib/files/upload";
import { FormError } from "@/components/app-shell/form-parts";
import { Panel, SectionLabel } from "@/components/app-shell/page-parts";
import { useAction } from "@/components/app-shell/use-action";
import { DataList } from "@/components/list/data-list";

// What only the Court Order plan shows (docs/base-court-order.md, "NQSphere"): the copies of the order while the plan waits
// for signatures (added and removed without sending it again; a signed plan is not changed) and, for the coordinator, who
// opened it.

/** Writes down that this person opened the plan (at most one line an hour). Shows nothing. */
export function OpenedMark({ kindKey, planId }: { kindKey: string; planId: string }) {
  useEffect(() => {
    void logOpened(kindKey, planId);
  }, [kindKey, planId]);
  return null;
}

export function OrderFiles({
  kindKey,
  planId,
  folder,
  files,
  links,
}: {
  kindKey: string;
  planId: string;
  /** "<service id>/<frame kind>/": where the files of this plan live. */
  folder: string;
  files: StoredFile[];
  links: Record<string, string>;
}) {
  const { pending, error, setError, run } = useAction();
  const [busy, setBusy] = useState(false);
  const save = (next: StoredFile[]) => run(() => setPlanFiles(kindKey, planId, next));

  async function add(list: FileList | null) {
    if (!list?.length) return;
    setBusy(true);
    setError(null);
    const added: StoredFile[] = [];
    for (const file of list) {
      const stored = await uploadToFolder(folder, file);
      if ("error" in stored) {
        setError(stored.error);
        break;
      }
      added.push(stored);
    }
    setBusy(false);
    if (added.length) save([...files, ...added]);
  }

  return (
    <div className="mt-4">
      <SectionLabel label="Copies of the order" note="Not part of what is signed" />
      <Panel className="space-y-1.5 text-[13px]">
        {files.map((f) => (
          <div key={f.path} className="flex items-center gap-1.5">
            <FileText className="size-4 shrink-0 text-nq-ink3" strokeWidth={1.75} />
            {links[f.path] ? (
              <a href={links[f.path]} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate text-nq-acc">
                {f.name}
              </a>
            ) : (
              <span className="min-w-0 flex-1 truncate">{f.name}</span>
            )}
            <button
              type="button"
              aria-label={`Remove ${f.name}`}
              disabled={pending || busy}
              onClick={() => save(files.filter((x) => x.path !== f.path))}
              className="rounded p-0.5 text-nq-ink3 hover:bg-nq-hover hover:text-nq-ink2"
            >
              <X className="size-4" strokeWidth={1.75} />
            </button>
          </div>
        ))}
        {files.length === 0 && <p className="text-nq-ink3">No copy yet.</p>}
        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-dashed border-nq-line2 px-3 py-1.5 text-nq-ink2 hover:bg-nq-hover">
          <Paperclip className="size-4" strokeWidth={1.75} />
          {busy || pending ? "Saving..." : "Add a file or a photo"}
          <input
            type="file"
            multiple
            accept={FILE_ACCEPT}
            disabled={busy || pending}
            className="sr-only"
            onChange={(e) => {
              void add(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
        <FormError message={error} />
      </Panel>
    </div>
  );
}

export function WhoOpened({ rows }: { rows: { id: string; when: string; at: string; byName: string; role: string; what: string }[] }) {
  return (
    <div className="mt-4">
      <SectionLabel label="Who opened it" note="Only the coordinator and the Service Admin see this" />
      <DataList
        id="plan-opened"
        noun={["line", "lines"]}
        empty="Nobody opened it yet."
        columns={[
          { key: "when", label: "When", type: "date" },
          { key: "who", label: "Who" },
          { key: "role", label: "Role" },
          { key: "what", label: "What" },
        ]}
        rows={rows.map((r) => ({
          id: r.id,
          cells: {
            when: { value: r.at, text: r.when, show: r.when },
            who: { value: r.byName },
            role: { value: r.role },
            what: { value: r.what },
          },
        }))}
      />
    </div>
  );
}
