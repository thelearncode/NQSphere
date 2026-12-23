"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { FormError, textareaClass } from "@/components/app-shell/form-parts";
import { Modal } from "@/components/app-shell/modal";
import { Pill } from "@/components/app-shell/page-parts";
import { RatingPicker, RiskPill } from "@/components/risk/rating";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { newRowId } from "@/lib/forms/table";
import { plain } from "@/lib/risk/library";
import { isMine, kidDone, KID_LINES, KID_RATING, missingRequired, nameIn, rowFromLibrary } from "@/lib/risk/model";
import type { EducatorData } from "@/lib/risk/read";
import { KID_KEYS, type KidKey, type RaDoc, type RaRow, type TypeKey } from "@/lib/risk/types";
import { cn } from "@/lib/utils";

// The risk plan of an assessment (docs/base-risk-assessments.md; Irene, 23/12/2026): the lines of the template, the ones
// added and, on top, one line for each kind of children the educator cares for (medical condition, support plan, parent
// requirement, court order), red until she explains what she does. The required lines cannot be changed. No child is
// named in the text: the families read it.

type Update = (change: (doc: RaDoc) => RaDoc) => void;

const GRID = "grid gap-x-4 gap-y-2 md:grid-cols-[minmax(200px,1.1fr)_88px_minmax(0,2.4fr)_88px_120px]";

export function RaRiskPlan({
  type,
  templateKey,
  doc,
  update,
  canEdit,
  educator,
}: {
  type: TypeKey;
  templateKey: string | null;
  doc: RaDoc;
  update: Update;
  canEdit: boolean;
  educator: EducatorData;
}) {
  const [editing, setEditing] = useState<RaRow | "new" | null>(null);
  const [excluding, setExcluding] = useState<RaRow | null>(null);
  const [reason, setReason] = useState("");

  const kids = KID_KEYS.filter((k) => educator.kids[k].length > 0);
  const missing = templateKey ? [] : missingRequired(type, doc);
  const required = doc.rows.filter((r) => r.required).length;
  const total = doc.rows.length + kids.length;

  const saveRow = (row: RaRow) =>
    update((d) => ({ ...d, rows: d.rows.some((r) => r.id === row.id) ? d.rows.map((r) => (r.id === row.id ? row : r)) : [...d.rows, row] }));
  const patch = (id: string, change: Partial<RaRow>) => update((d) => ({ ...d, rows: d.rows.map((r) => (r.id === id ? { ...r, ...change } : r)) }));
  const setKid = (key: KidKey, value: string) => update((d) => ({ ...d, kids: { ...d.kids, [key]: value } }));

  const what = (row: { area: string; hazard: string; injury: string }, tags: React.ReactNode, titleClass?: string) => (
    <div className="min-w-0">
      <p className={cn("font-medium", titleClass)}>{row.area}</p>
      <p className="text-[13px] text-nq-ink2">{row.hazard}</p>
      {row.injury && <p className="text-xs text-nq-ink3">Could cause: {row.injury}</p>}
      <div className="mt-1.5 flex flex-wrap gap-1">{tags}</div>
    </div>
  );
  const cell = (label: string, children: React.ReactNode) => (
    <div className="flex items-start gap-2 md:block">
      <span className="text-xs text-nq-ink3 md:hidden">{label}</span>
      {children}
    </div>
  );

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        {canEdit && (
          <Button type="button" size="sm" variant="outline" onClick={() => setEditing("new")}>
            <Plus className="size-4" strokeWidth={1.75} /> Add a line
          </Button>
        )}
        <p className="ml-auto text-[13px] text-nq-ink3">
          {total} {total === 1 ? "line" : "lines"}
          {required > 0 && ` · ${required} required by your service`}
        </p>
      </div>
      {missing.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-3 rounded-lg border border-nq-warn/40 bg-nq-warnbg px-4 py-2.5 text-[13px]">
          <span className="flex-1">
            Your service requires {missing.length === 1 ? "one line" : `${missing.length} lines`} that {missing.length === 1 ? "is" : "are"} not in this plan.
          </span>
          {canEdit && (
            <Button type="button" size="sm" onClick={() => update((d) => ({ ...d, rows: [...missing.map(rowFromLibrary), ...d.rows] }))}>
              Add them
            </Button>
          )}
        </div>
      )}
      <div className={cn(GRID, "hidden border-b border-nq-line px-3 pb-1.5 text-xs text-nq-ink3 md:grid")}>
        <span>Activity, hazard and injury</span>
        <span>Risk before</span>
        <span>Controls to minimise the risk</span>
        <span>Risk after</span>
        <span>Who and when</span>
      </div>
      {total === 0 && <p className="px-3 py-4 text-[13px] text-nq-ink2">No lines yet.</p>}

      {kids.map((key) => {
        const line = KID_LINES[key];
        const text = doc.kids[key] ?? "";
        const name = nameIn(text, educator.childNames);
        const done = kidDone(text, educator.childNames);
        return (
          <div key={key} className={cn(GRID, "border-b border-nq-line px-3 py-3", !done && "bg-nq-badbg/60")}>
            {what(line, !done && <Pill tone="bad">Explain what you do</Pill>, "text-nq-bad")}
            {cell("Risk before", <RiskPill rating={KID_RATING.before} />)}
            <div className="min-w-0">
              <div className="mb-2 rounded-lg border border-nq-line bg-white px-3 py-2 text-[13px]">
                <p className="text-xs font-medium text-nq-ink3">Why this line is here</p>
                <ul>
                  {educator.kids[key].map((c, i) => (
                    <li key={`${c.name}${i}`}>
                      <span className="font-medium">{c.name}</span>
                      {c.what ? ` · ${c.what}` : ""}
                    </li>
                  ))}
                </ul>
                <p className="mt-1 text-xs text-nq-ink3">Only you and your coordinator see this box.</p>
              </div>
              {canEdit ? (
                <textarea
                  value={text}
                  onChange={(e) => setKid(key, e.target.value)}
                  placeholder={line.hint}
                  aria-label={`${line.area}: what you do`}
                  maxLength={2000}
                  className={cn(textareaClass, !done && "border-nq-bad")}
                />
              ) : (
                <p className="whitespace-pre-line text-[13px]">{text || <span className="text-nq-bad">Not explained yet.</span>}</p>
              )}
              {canEdit && (
                <p className={cn("mt-1 text-xs", name ? "font-medium text-nq-bad" : "text-nq-ink3")}>
                  {name ? `Take "${name}" out: no children's names here, the families read it.` : "No children's names here. At least 5 words."}
                </p>
              )}
            </div>
            {cell("Risk after", done ? <RiskPill rating={KID_RATING.after} /> : <span className="text-xs text-nq-bad">Explain first</span>)}
            {cell("Who and when", <p className="text-[13px]">Educator<br /><span className="text-nq-ink3">Before and during</span></p>)}
          </div>
        );
      })}

      {doc.rows.map((row) => (
        <div key={row.id} className={cn(GRID, "border-b border-nq-line px-3 py-3", row.na && "opacity-60")}>
          {what(
            row,
            <>
              {row.required && <Pill>Required by your service</Pill>}
              {!row.required && isMine(row) && !row.na && <Pill tone="accent">Yours</Pill>}
              {row.applies && !row.na && <span className="text-xs text-nq-ink3">Applies to: {row.applies}</span>}
              {row.na && <Pill>Not applicable</Pill>}
            </>,
          )}
          {cell("Risk before", <RiskPill rating={row.before} />)}
          <div className="min-w-0">
            {row.na ? (
              <p className="text-[13px]">Not applicable: {row.na}</p>
            ) : (
              <>
                <ul className="list-disc space-y-0.5 pl-4 text-[13px]">
                  {row.controls.map((c, i) => (
                    <li key={i}>{plain(c)}</li>
                  ))}
                </ul>
                {row.here && (
                  <div className="mt-2 rounded-lg bg-nq-page px-3 py-2">
                    <p className="text-xs font-medium text-nq-ink3">At this venue</p>
                    <ul className="list-disc space-y-0.5 pl-4 text-[13px]">
                      {row.here.map((c, i) => (
                        <li key={i}>{plain(c)}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            )}
            {canEdit && !row.required && (
              <div className="mt-1.5 flex flex-wrap gap-3 text-xs">
                {row.na ? (
                  <button type="button" className="text-nq-acc hover:underline" onClick={() => patch(row.id, { na: undefined })}>
                    It applies
                  </button>
                ) : (
                  <>
                    <button type="button" className="text-nq-acc hover:underline" onClick={() => setEditing(row)}>
                      Edit
                    </button>
                    <button
                      type="button"
                      className="text-nq-acc hover:underline"
                      onClick={() => {
                        setReason("");
                        setExcluding(row);
                      }}
                    >
                      Not applicable
                    </button>
                  </>
                )}
                {row.added && (
                  <button type="button" className="text-nq-bad hover:underline" onClick={() => update((d) => ({ ...d, rows: d.rows.filter((r) => r.id !== row.id) }))}>
                    Remove
                  </button>
                )}
              </div>
            )}
          </div>
          {cell("Risk after", row.na ? null : <RiskPill rating={row.after} />)}
          {cell(
            "Who and when",
            <p className="text-[13px]">
              {row.who}
              <br />
              <span className="text-nq-ink3">{row.when}</span>
            </p>,
          )}
        </div>
      ))}
      <p className="mt-3 text-xs text-nq-ink3">
        Ratings use the 5 × 5 matrix. A line still Very high after the controls cannot be signed; a High one needs a written reason from the coordinator.
      </p>

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === "new" ? "Add a line" : "Edit the line"} wide>
        <LineForm
          row={editing === "new" ? null : editing}
          onCancel={() => setEditing(null)}
          onSave={(row) => {
            saveRow(row);
            setEditing(null);
          }}
        />
      </Modal>
      <Modal open={excluding !== null} onClose={() => setExcluding(null)} title="Not applicable">
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (excluding && reason.trim()) {
              patch(excluding.id, { na: reason.trim() });
              setExcluding(null);
            }
          }}
        >
          <p className="text-sm">Why does &quot;{excluding?.area}&quot; not apply?</p>
          <Input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} aria-label="Why it does not apply" />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setExcluding(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!reason.trim()}>
              Not applicable
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function LineForm({ row, onCancel, onSave }: { row: RaRow | null; onCancel: () => void; onSave: (row: RaRow) => void }) {
  const [value, setValue] = useState({
    area: row?.area ?? "",
    hazard: row?.hazard ?? "",
    injury: row?.injury ?? "",
    controls: (row?.controls ?? []).map(plain).join("\n"),
    before: row?.before ?? "P3",
    after: row?.after ?? "U3",
    who: row?.who ?? "Educator",
    when: row?.when ?? "",
  });
  const [error, setError] = useState<string | null>(null);
  const set = (key: keyof typeof value) => (v: string) => setValue((x) => ({ ...x, [key]: v }));
  const input = (key: "area" | "hazard" | "injury" | "who" | "when", label: string, max: number, className?: string) => (
    <label className={cn("block space-y-1.5", className)}>
      <span className="nq-label">{label}</span>
      <Input value={value[key]} onChange={(e) => set(key)(e.target.value)} maxLength={max} />
    </label>
  );

  return (
    <form
      className="max-h-[72vh] space-y-3 overflow-y-auto pr-1"
      onSubmit={(e) => {
        e.preventDefault();
        const controls = value.controls
          .split("\n")
          .map((c) => c.trim())
          .filter(Boolean);
        if (!value.area.trim() || !controls.length) return setError("Write the activity and at least one control.");
        onSave({
          ...(row ?? { id: newRowId(), added: "you" as const }),
          area: value.area.trim(),
          hazard: value.hazard.trim(),
          injury: value.injury.trim(),
          controls,
          before: value.before,
          after: value.after,
          who: value.who.trim(),
          when: value.when.trim(),
        });
      }}
    >
      {input("area", "Activity", 200)}
      {input("hazard", "Hazard", 500)}
      {input("injury", "Could cause", 300)}
      <label className="block space-y-1.5">
        <span className="nq-label">Controls to minimise the risk (one per line)</span>
        <textarea value={value.controls} onChange={(e) => set("controls")(e.target.value)} className={cn(textareaClass, "min-h-[140px]")} />
      </label>
      <div className="flex flex-wrap gap-x-8 gap-y-3">
        <RatingPicker label="Risk before" value={value.before} onChange={set("before")} />
        <RatingPicker label="Risk after" value={value.after} onChange={set("after")} />
      </div>
      <div className="flex flex-wrap gap-3">
        {input("who", "Who", 100, "w-full sm:w-[220px]")}
        {input("when", "When", 100, "w-full sm:w-[220px]")}
      </div>
      <FormError message={error} />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">{row ? "Done" : "Add"}</Button>
      </div>
    </form>
  );
}
