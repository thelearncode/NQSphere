"use client";

import { useEffect, useRef, useState } from "react";
import { FileSpreadsheet, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/app-shell/modal";
import { Pill } from "@/components/app-shell/page-parts";
import { Field, FormError, selectClass } from "@/components/app-shell/form-parts";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
import { importBatch, importGuide, previewImport } from "@/lib/people/import-actions";
import { IMPORT_BATCH, type BatchResult, type GuideColumn, type Preview } from "@/lib/people/import-types";
import type { Option } from "@/lib/people/types";

// The bulk upload of the team (Irene, 18/12/2026, docs/base-the-team.md): the button "Import from Excel", the "i" next
// to it (the structure of the file and the empty template) and the window with its steps: choose the role and the file,
// see each row, import. Everyone enters as "Not invited": nothing is sent.

const templateHref = (role: string) => `/master-data/the-team/template?role=${encodeURIComponent(role)}`;

const preferred = (roles: Option[]) => roles.find((r) => r.value === "EDUCATOR")?.value ?? roles[0]?.value ?? "";

export function ImportPeople({ roles, onDone }: { roles: Option[]; onDone: (message: string) => void }) {
  const [importing, setImporting] = useState(false);
  const [guiding, setGuiding] = useState(false);
  return (
    <>
      <Button variant="outline" onClick={() => setImporting(true)}>
        <FileSpreadsheet className="size-4" strokeWidth={1.75} />
        Import from Excel
      </Button>
      <button
        type="button"
        onClick={() => setGuiding(true)}
        aria-label="How the Excel works"
        title="How the Excel works"
        className="flex size-9 items-center justify-center rounded-md border border-input bg-white text-nq-ink2 hover:text-nq-acc"
      >
        <Info className="size-4" strokeWidth={1.75} />
      </button>
      <GuideWindow open={guiding} onClose={() => setGuiding(false)} roles={roles} />
      <ImportWindow
        open={importing}
        onClose={() => setImporting(false)}
        roles={roles}
        onDone={(message) => {
          setImporting(false);
          onDone(message);
        }}
      />
    </>
  );
}

// ---- The information window: the structure of the Excel, per role, and the empty file.

function GuideWindow({ open, onClose, roles }: { open: boolean; onClose: () => void; roles: Option[] }) {
  const [role, setRole] = useState(() => preferred(roles));
  const [columns, setColumns] = useState<GuideColumn[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !role) return;
    let current = true;
    importGuide(role).then((result) => {
      if (!current) return;
      if ("error" in result) {
        setError(result.error);
        setColumns(null);
      } else {
        setError(null);
        setColumns(result.columns);
      }
    });
    return () => {
      current = false;
    };
  }, [open, role]);

  const listColumns: ListColumn[] = [
    { key: "header", label: "Column" },
    { key: "required", label: "Required" },
    { key: "how", label: "What to write" },
    { key: "example", label: "Example" },
  ];
  const rows: ListRow[] = (columns ?? []).map((c) => ({
    id: c.header,
    cells: {
      header: { value: c.header, show: <span className="font-medium">{c.header}</span> },
      required: { value: c.required ? "Yes" : "No" },
      how: { value: c.how, show: <span className="text-nq-ink2">{c.how}</span> },
      example: { value: c.example, show: <span className="text-nq-ink3">{c.example}</span> },
    },
  }));

  return (
    <Modal open={open} onClose={onClose} title="How the Excel works" wide>
      <div className="space-y-4">
        <p className="text-[13px] text-nq-ink3">
          One file, one role: you choose the role when you upload it. The first row has the headers; each person after it.
          Nothing is sent when you upload: you send each invitation later, from their file or from the list. The columns
          come from the professional details form of your service, so if the form changes, the file changes.
        </p>
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Role of the people in the file" htmlFor="guide-role" className="w-56">
            <select id="guide-role" value={role} onChange={(e) => setRole(e.target.value)} className={selectClass}>
              {roles.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </Field>
          <Button asChild>
            <a href={templateHref(role)}>Download the empty template</a>
          </Button>
        </div>
        <FormError message={error} />
        {columns && (
          <DataList id="import-guide" columns={listColumns} rows={rows} empty="No columns." noun={["column", "columns"]} search={false} />
        )}
        <p className="text-[13px] text-nq-ink3">
          You can also upload a report you already have, as it is: the columns are recognised by their name (for example
          &ldquo;Registration Date&rdquo; is the start date), the ones that mean nothing here are left out, and what the file
          does not have can be filled later. The WWC is not loaded from the Excel yet.
        </p>
      </div>
    </Modal>
  );
}

// ---- The import window.

type Stage = "choose" | "preview" | "importing" | "done";

function ImportWindow({
  open,
  onClose,
  roles,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  roles: Option[];
  onDone: (message: string) => void;
}) {
  // While people are being added the window can't be closed. Its content is only drawn while it is open, so it starts
  // at the first step every time.
  const [locked, setLocked] = useState(false);
  return (
    <Modal open={open} onClose={onClose} title="Import from Excel" wide locked={locked}>
      <ImportBody roles={roles} onClose={onClose} onDone={onDone} onLock={setLocked} />
    </Modal>
  );
}

function ImportBody({
  roles,
  onClose,
  onDone,
  onLock,
}: {
  roles: Option[];
  onClose: () => void;
  onDone: (message: string) => void;
  onLock: (locked: boolean) => void;
}) {
  const [stage, setStage] = useState<Stage>("choose");
  const [role, setRole] = useState(() => preferred(roles));
  const [preview, setPreview] = useState<Preview | null>(null);
  const [results, setResults] = useState<BatchResult[]>([]);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  // Which document of the service is the WWC ("" = do not load the WWC).
  const [wwcType, setWwcType] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  async function read() {
    const file = fileRef.current?.files?.[0];
    if (!file) return setError("Choose the Excel file.");
    setError(null);
    setReading(true);
    const formData = new FormData();
    formData.set("roleCode", role);
    formData.set("file", file);
    try {
      const result = await previewImport(formData);
      if ("error" in result) setError(result.error);
      else {
        setPreview(result.preview);
        setWwcType(result.preview.wwcTypes?.find((t) => t.guess)?.value ?? "");
        setStage("preview");
      }
    } catch {
      setError("The file could not be read. It may be too big: split it in two.");
    }
    setReading(false);
  }

  const ready = preview?.rows.filter((r) => r.errors.length === 0) ?? [];

  async function run() {
    if (!preview) return;
    setStage("importing");
    onLock(true);
    setProgress(0);
    const all: BatchResult[] = [];
    const rows = ready.map((r) => r.row);
    for (let i = 0; i < rows.length; i += IMPORT_BATCH) {
      const chunk = rows.slice(i, i + IMPORT_BATCH);
      try {
        const result = await importBatch(role, chunk, wwcType || null);
        if ("error" in result) {
          all.push(...chunk.map((r) => ({ line: r.line, name: `${r.firstName} ${r.surname}`, email: r.email, ok: false, messages: [result.error] })));
        } else all.push(...result.results);
      } catch {
        all.push(...chunk.map((r) => ({ line: r.line, name: `${r.firstName} ${r.surname}`, email: r.email, ok: false, messages: ["The server did not answer. Check The Team before trying again."] })));
      }
      setProgress(Math.min(i + IMPORT_BATCH, rows.length));
      setResults([...all]);
    }
    setStage("done");
    onLock(false);
  }

  const roleLabel = roles.find((r) => r.value === role)?.label ?? "";

  return (
    <>
      {stage === "choose" && (
        <div className="space-y-4">
          <p className="text-[13px] text-nq-ink3">
            Everyone in the file is added with the same role and as <strong>Not invited</strong>: nothing is sent. You send
            the invitations later, when everything is ready.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Role of the people in the file" htmlFor="import-role">
              <select id="import-role" value={role} onChange={(e) => setRole(e.target.value)} className={selectClass}>
                {roles.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Excel file (.xlsx)" htmlFor="import-file">
              <input
                id="import-file"
                ref={fileRef}
                type="file"
                accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                className="block w-full text-sm file:mr-3 file:rounded-md file:border file:border-input file:bg-white file:px-3 file:py-1.5 file:text-sm"
              />
            </Field>
          </div>
          <p className="text-xs text-nq-ink3">
            No file yet?{" "}
            <a href={templateHref(role)} className="text-nq-acc hover:underline">
              Download the empty template for {roleLabel}
            </a>
            , or use the information button next to Import to see each column.
          </p>
          <FormError message={error} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="button" onClick={read} disabled={reading}>
              {reading ? "Reading..." : "Read the file"}
            </Button>
          </div>
        </div>
      )}

      {stage === "preview" && preview && (
        <div className="space-y-4">
          <p className="text-sm">
            <strong>{preview.rows.length}</strong> {preview.rows.length === 1 ? "person" : "people"} in the file:{" "}
            <strong>{ready.length}</strong> can be added as {roleLabel}
            {preview.rows.length - ready.length > 0 && (
              <>
                , <strong className="text-nq-bad">{preview.rows.length - ready.length}</strong> have a problem and will not be added
              </>
            )}
            .
          </p>
          {preview.notes.map((n) => (
            <p key={n} className="text-[13px] text-nq-warn">
              {n}
            </p>
          ))}
          {preview.ignored.length > 0 && (
            <p className="text-[13px] text-nq-ink3">Columns left out (they mean nothing here): {preview.ignored.join(", ")}.</p>
          )}
          {preview.wwcTypes && (
            <div className="max-w-md">
              <Field
                label="Which document is the WWC?"
                htmlFor="import-wwc"
                hint="The WWC number and expiry date go to this document, without its card: each person uploads it later and it is checked then."
              >
                <select id="import-wwc" value={wwcType} onChange={(e) => setWwcType(e.target.value)} className={selectClass}>
                  <option value="">Do not load the WWC</option>
                  {preview.wwcTypes.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </Field>
              {preview.wwcTypes.length === 0 && (
                <p className="mt-1 text-xs text-nq-warn">Your service asks for no document yet. Add the WWC in Documents (What we ask for) first.</p>
              )}
            </div>
          )}
          <DataList
            id="import-preview"
            columns={[
              { key: "line", label: "Line", type: "number" },
              { key: "name", label: "Person" },
              { key: "result", label: "Result" },
              { key: "notes", label: "Notes" },
            ]}
            rows={preview.rows.map((r) => ({
              id: String(r.row.line),
              cells: {
                line: { value: r.row.line },
                name: {
                  value: `${r.row.firstName} ${r.row.surname}`.trim(),
                  also: r.row.email,
                  show: (
                    <span className="block min-w-0">
                      <span className="block truncate font-medium">{`${r.row.firstName} ${r.row.surname}`.trim() || "(no name)"}</span>
                      <span className="block truncate text-xs text-nq-ink3">{r.row.email}</span>
                    </span>
                  ),
                },
                result: {
                  value: r.errors.length ? "Not added" : r.warnings.length ? "Added, check" : "Ready",
                  show: r.errors.length ? <Pill tone="bad">Not added</Pill> : r.warnings.length ? <Pill tone="warn">Added, check</Pill> : <Pill tone="ok">Ready</Pill>,
                },
                notes: {
                  value: [...r.errors, ...r.warnings].join(" "),
                  show: (
                    <span className="block text-xs">
                      {r.errors.map((e) => (
                        <span key={e} className="block text-nq-bad">
                          {e}
                        </span>
                      ))}
                      {r.warnings.map((w) => (
                        <span key={w} className="block text-nq-ink2">
                          {w}
                        </span>
                      ))}
                    </span>
                  ),
                },
              },
            }))}
            empty="No people."
            noun={["person", "people"]}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setStage("choose")}>
              Back
            </Button>
            <Button type="button" onClick={run} disabled={ready.length === 0}>
              Add {ready.length} {ready.length === 1 ? "person" : "people"}
            </Button>
          </div>
        </div>
      )}

      {stage === "importing" && (
        <div className="space-y-3 py-6 text-center">
          <p className="text-sm">
            Adding people... {progress} of {ready.length}
          </p>
          <p className="text-xs text-nq-ink3">Please keep this window open until it finishes.</p>
        </div>
      )}

      {stage === "done" && <DoneStep results={results} onClose={onDone} />}
    </>
  );
}

function DoneStep({ results, onClose }: { results: BatchResult[]; onClose: (message: string) => void }) {
  const added = results.filter((r) => r.ok).length;
  const failed = results.length - added;
  const withNotes = results.filter((r) => !r.ok || r.messages.length > 0);
  const message = `${added} ${added === 1 ? "person" : "people"} added as Not invited${failed ? `, ${failed} not added` : ""}. Nothing has been sent.`;
  return (
    <div className="space-y-4">
      <p className="text-sm">{message}</p>
      {withNotes.length > 0 && (
        <DataList
          id="import-result"
          columns={[
            { key: "line", label: "Line", type: "number" },
            { key: "name", label: "Person" },
            { key: "result", label: "Result" },
            { key: "notes", label: "Notes" },
          ]}
          rows={withNotes.map((r) => ({
            id: String(r.line),
            cells: {
              line: { value: r.line },
              name: { value: r.name, also: r.email },
              result: { value: r.ok ? "Added" : "Not added", show: <Pill tone={r.ok ? "warn" : "bad"}>{r.ok ? "Added, check" : "Not added"}</Pill> },
              notes: { value: r.messages.join(" "), show: <span className="text-xs">{r.messages.join(" ")}</span> },
            },
          }))}
          empty="Nothing to check."
          noun={["person", "people"]}
        />
      )}
      <div className="flex justify-end">
        <Button type="button" onClick={() => onClose(message)}>
          Done
        </Button>
      </div>
    </div>
  );
}
