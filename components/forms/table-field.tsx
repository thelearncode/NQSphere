"use client";

import { Fragment, useLayoutEffect, useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Modal } from "@/components/app-shell/modal";
import { selectClass } from "@/components/app-shell/form-parts";
import { cn } from "@/lib/utils";
import { CONSEQUENCES, LIKELIHOODS, RISK_COLOURS, levelAt, riskKey, riskLevelOf, splitRisk } from "@/lib/forms/risk-matrix";
import { byWho, isByWho, newRowId, rowIsEmpty, rowsOf } from "@/lib/forms/table";
import type { DateFormat } from "@/lib/date-format";
import { formatDate } from "@/lib/date-format";
import type { TableColumn, TableDef, TableRow } from "@/lib/forms/types";

// The "table" question on the sheet (docs/base-medical-condition.md; Irene, 22/11/2026: tables with a header, a bin on
// the right, cells that grow with their text). Written (TableInput) or read (TableView). Every cell is a box like any
// other field and a line is added with a button; on a phone each line is a card (Irene, 22/12/2026, instead of the
// empty line at the end; docs/base-diseno.md "Formularios").

const cellInput = "block w-full rounded-md border border-input bg-white px-2.5 py-1.5 text-sm shadow-sm";

/** The box of a table inside a section, headed by its name. */
export function TableGroup({
  title,
  required,
  half,
  children,
}: {
  title: string;
  required?: boolean;
  /** A short answer: two boxes side by side instead of the whole width. */
  half?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={`min-w-0 overflow-hidden rounded-[10px] border-[1.5px] border-nq-area/35 ${half ? "" : "sm:col-span-2"}`}>
      {title && (
        <p className="bg-nq-areabg px-4 py-2 text-[15px] font-semibold text-nq-area">
          {title}
          {required && <span className="text-nq-bad"> *</span>}
        </p>
      )}
      <div className="p-3">{children}</div>
    </div>
  );
}

/** The name of a column; not the name of the table again, which already heads its box. */
const headOf = (c: TableColumn, label: string | undefined) => (c.label !== label ? c.label : c.key === "name" ? "Name" : "");

function AddLine({ who, onClick }: { who?: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mt-1 inline-flex items-center gap-1 rounded-md border-[1.5px] border-nq-area px-3 py-1.5 text-[13px] font-semibold text-nq-area hover:bg-nq-areabg"
    >
      <Plus className="size-3.5" strokeWidth={2} /> {who ? `Add a line for ${who}` : "Add a line"}
    </button>
  );
}

/** One tone for each person of a "Who | Will" table (not red or orange: those are for warnings). */
const WHO_TONES: Record<string, { head: string; rows: string }> = {
  Educator: { head: "bg-nq-accbg text-nq-acc", rows: "border-l-4 border-nq-acc/50" },
  Supervisor: { head: "bg-violet-50 text-violet-800", rows: "border-l-4 border-violet-300" },
  Parents: { head: "bg-emerald-50 text-emerald-800", rows: "border-l-4 border-emerald-300" },
};
const toneOf = (who: string) => WHO_TONES[who] ?? { head: "bg-nq-page text-nq-ink2", rows: "border-l-4 border-nq-line2" };

/** A text box that grows with its text (no scroll). */
function AutoText({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);
  return (
    <textarea
      ref={ref}
      rows={1}
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cn(cellInput, "resize-none overflow-hidden")}
    />
  );
}

/** The ball of a risk level, and its name. */
export function RiskBall({ value, empty = "Set" }: { value: string | undefined; empty?: string }) {
  const level = riskLevelOf(value);
  if (!level) {
    return (
      <span className="inline-flex items-center gap-1.5 text-nq-ink3">
        <i className="inline-block size-3 rounded-full border-[1.5px] border-dashed border-nq-line2" />
        {empty}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5">
      <i className="inline-block size-3 rounded-full" style={{ background: RISK_COLOURS[level] }} />
      {level}
    </span>
  );
}

/** The ACECQA matrix in a window: one click on a cell sets consequence and likelihood. */
function Matrix({ open, value, onPick, onClose }: { open: boolean; value: string | undefined; onPick: (v: string) => void; onClose: () => void }) {
  const current = splitRisk(value);
  return (
    <Modal open={open} onClose={onClose} title="Risk level" reading>
      <div className="space-y-3">
        <p className="text-[13px] text-nq-ink2">
          Choose how bad it would be (rows) and how likely it is (columns). The level comes from the ACECQA matrix.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full border-separate border-spacing-1 text-xs">
            <thead>
              <tr>
                <th className="text-left font-normal text-nq-ink3">Consequence</th>
                {LIKELIHOODS.map((l) => (
                  <th key={l.key} className="font-normal text-nq-ink3">
                    {l.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {CONSEQUENCES.map((c) => (
                <tr key={c.key}>
                  <th scope="row" className="pr-2 text-left font-normal text-nq-ink2">
                    {c.label}
                  </th>
                  {LIKELIHOODS.map((l, i) => {
                    const level = levelAt(c.key, i);
                    const on = current?.consequence === c.key && current.likelihood === l.key;
                    return (
                      <td key={l.key} className="p-0">
                        <button
                          type="button"
                          onClick={() => onPick(riskKey(c.key, l.key))}
                          aria-label={`${c.label}, ${l.label}: ${level}`}
                          className={cn(
                            "h-10 w-full rounded-md text-[11px] font-medium text-white",
                            on ? "ring-2 ring-nq-ink ring-offset-1" : "opacity-90 hover:opacity-100",
                            level === "Moderate" && "text-nq-ink",
                          )}
                          style={{ background: RISK_COLOURS[level] }}
                        >
                          {level}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex justify-between">
          <button type="button" className="text-[13px] text-nq-acc" onClick={() => onPick("")}>
            Clear the level
          </button>
          <button type="button" className="text-[13px] text-nq-ink2" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </Modal>
  );
}

const widthStyle = (c: TableColumn, total: number) => ({ width: `${((c.width ?? 3) / total) * 100}%` });

/** A table to fill in: the rows, each cell in its box, a trash on each row and a button to add one. */
export function TableInput({
  table,
  label,
  value,
  onChange,
}: {
  table: TableDef;
  label: string;
  value: unknown;
  onChange: (rows: TableRow[]) => void;
}) {
  const rows = rowsOf(value);
  const [picking, setPicking] = useState<{ id: string; col: string } | null>(null);
  const edit = table.edit !== false;
  const total = table.columns.reduce((n, c) => n + (c.width ?? 3), 0);
  // "Who | Will": a block for each person, each with its own button (Who comes written).
  const grouped = isByWho(table);
  const groups = grouped ? byWho(rows, edit) : [{ who: "", rows }];
  const columns = grouped ? table.columns.filter((c) => c.key !== "who") : table.columns;

  function setCell(id: string, col: TableColumn, v: string) {
    onChange(
      rows.map((r) => {
        if (r._id === id) return { ...r, [col.key]: v } as TableRow;
        // The parent who gets the plan: only one row.
        if (col.type === "radio" && v === "yes") return { ...r, [col.key]: "" } as TableRow;
        return r;
      }),
    );
  }

  const add = (who: string) => onChange([...rows, { _id: newRowId(), ...(who ? { who } : {}) } as TableRow]);

  const pickedRow = picking ? rows.find((r) => r._id === picking.id) : undefined;
  // A line with nobody written keeps the "Who" box, so it can be given to somebody.
  const columnsFor = (who: string) => (grouped && !who ? table.columns : columns);

  return (
    <div className="overflow-x-auto sm:col-span-2">
      {(rows.length > 0 || grouped) && (
        <table className="w-full table-fixed text-sm max-sm:block">
          {/* "Who | Will": the name of each block is the heading; a lone "Will" over them says nothing (Irene, 22/12/2026). */}
          <thead className={cn("max-sm:hidden", grouped && columns.length === 1 && groups.every((g) => g.who) && "sr-only")}>
            <tr className="text-left text-[13px] text-nq-ink">
              {columns.map((c) => (
                <th key={c.key} style={widthStyle(c, total)} className="px-1 pb-1 font-semibold">
                  {headOf(c, label)}
                </th>
              ))}
              {edit && <th className="w-9" aria-label="Remove" />}
            </tr>
          </thead>
          <tbody className="max-sm:block">
            {groups.map((g) => (
              <Fragment key={g.who}>
                {grouped && (
                  <tr className="max-sm:block">
                    <th colSpan={columnsFor(g.who).length + (edit ? 1 : 0)} scope="rowgroup" className={cn("px-3 py-1.5 text-left text-[13px] font-semibold max-sm:block", toneOf(g.who).head)}>
                      {g.who || "Nobody yet"}
                    </th>
                  </tr>
                )}
                {g.rows.map((row) => (
                  <tr key={row._id} className="align-top max-sm:my-2 max-sm:block max-sm:rounded-[10px] max-sm:border max-sm:border-nq-line2 max-sm:p-2">
                    {columnsFor(g.who).map((c, ci) => (
                      <td key={c.key} className={cn("p-1 max-sm:block", grouped && ci === 0 && toneOf(g.who).rows)}>
                        <span aria-hidden className="nq-label mb-1 sm:hidden">
                          {headOf(c, label) || label}
                        </span>
                        {c.type === "long_text" ? (
                          <AutoText
                            label={`${label}: ${c.label}`}
                            value={row[c.key] ?? ""}
                            onChange={(v) => setCell(row._id, c, v)}
                          />
                        ) : c.type === "choice" ? (
                          <select
                            aria-label={`${label}: ${c.label}`}
                            value={row[c.key] ?? ""}
                            onChange={(e) => setCell(row._id, c, e.target.value)}
                            className={selectClass}
                          >
                            <option value="" />
                            {(c.options ?? []).map((o) => (
                              <option key={o.key} value={o.key}>
                                {o.label}
                              </option>
                            ))}
                          </select>
                        ) : c.type === "risk" ? (
                          <button
                            type="button"
                            onClick={() => setPicking({ id: row._id, col: c.key })}
                            className={cn(cellInput, "border-[1.5px] border-[#a9a79c] text-left hover:bg-nq-hover")}
                          >
                            <RiskBall value={row[c.key]} />
                          </button>
                        ) : c.type === "radio" ? (
                          <label className="flex justify-center py-2 max-sm:justify-start">
                            <input
                              type="radio"
                              name={`${label}-${c.key}`}
                              aria-label={`${c.label}: ${row.name ?? ""}`}
                              checked={row[c.key] === "yes"}
                              onChange={() => setCell(row._id, c, "yes")}
                              onClick={() => row[c.key] === "yes" && setCell(row._id, c, "")}
                              className="size-4 cursor-pointer accent-nq-acc"
                            />
                          </label>
                        ) : (
                          <input
                            type={c.type === "date" ? "date" : c.type === "phone" ? "tel" : c.type === "email" ? "email" : "text"}
                            aria-label={`${label}: ${c.label}`}
                            value={row[c.key] ?? ""}
                            onChange={(e) => setCell(row._id, c, e.target.value)}
                            className={cellInput}
                          />
                        )}
                      </td>
                    ))}
                    {edit && (
                      <td className="p-1 text-center max-sm:block max-sm:text-right">
                        <button
                          type="button"
                          aria-label="Remove this row"
                          onClick={() => onChange(rows.filter((r) => r._id !== row._id))}
                          className="rounded p-2 text-nq-ink3 hover:bg-nq-hover hover:text-nq-bad"
                        >
                          <Trash2 className="size-4" strokeWidth={1.75} />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
                {grouped && edit && g.who && (
                  <tr className="max-sm:block">
                    <td colSpan={columns.length + 1} className="px-1 pb-3 max-sm:block">
                      <AddLine who={g.who} onClick={() => add(g.who)} />
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      )}
      {!grouped && edit && <AddLine onClick={() => add("")} />}
      {!edit && rows.length === 0 && <p className="px-2 py-2 text-[13px] text-nq-ink3">Nothing here.</p>}
      <Matrix
        open={Boolean(picking)}
        value={picking && pickedRow ? pickedRow[picking.col] : undefined}
        onPick={(v) => {
          if (picking) {
            const col = table.columns.find((c) => c.key === picking.col);
            if (col) setCell(picking.id, col, v);
          }
          setPicking(null);
        }}
        onClose={() => setPicking(null)}
      />
    </div>
  );
}

/**
 * A table to read. `fresh`: ids of rows new since the person signed (yellow). `onSuggest`: the educator may click the
 * text of the suggest column to propose another one (docs/base-medical-condition.md, point 9).
 */
export function TableView({
  table,
  label,
  value,
  dateFormat,
  timeZone,
  fresh,
  extraByRow,
}: {
  table: TableDef;
  /** The name of the box around it, so a column does not repeat it. */
  label?: string;
  value: unknown;
  dateFormat: DateFormat;
  timeZone: string;
  fresh?: Set<string>;
  /** Under the suggest column of a row: its pending suggestion (a note, a button). */
  extraByRow?: Record<string, React.ReactNode>;
}) {
  const rows = rowsOf(value).filter((r) => !rowIsEmpty(table, r));
  if (rows.length === 0) return <p className="px-2 py-1 text-[13px] text-nq-ink3">Nothing here.</p>;
  const total = table.columns.reduce((n, c) => n + (c.width ?? 3), 0);
  // "Who | Will": a block for each person; the name heads it.
  const grouped = isByWho(table);
  const groups = grouped ? byWho(rows) : [{ who: "", rows }];
  const columns = grouped ? table.columns.filter((c) => c.key !== "who") : table.columns;
  return (
    <div className="overflow-x-auto sm:col-span-2">
      <table className="w-full table-fixed text-sm">
        <thead className={cn(grouped && columns.length === 1 && groups.every((g) => g.who) && "sr-only")}>
          <tr className="border-b border-nq-line text-left text-[13px] text-nq-ink">
            {columns.map((c) => (
              <th key={c.key} style={widthStyle(c, total)} className="px-2 py-1.5 font-semibold">
                {headOf(c, label)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {groups.map((g) => (
            <Fragment key={g.who}>
              {grouped && g.who && (
                <tr>
                  <th colSpan={columns.length} scope="rowgroup" className={cn("px-3 py-1.5 text-left text-[13px] font-medium", toneOf(g.who).head)}>
                    {g.who}
                  </th>
                </tr>
              )}
              {g.rows.map((row) => (
            <tr key={row._id} className={cn("border-b border-nq-line align-top last:border-0", fresh?.has(row._id) && "bg-yellow-50")}>
              {columns.map((c, ci) => {
                const v = row[c.key];
                return (
                  <td key={c.key} className={cn("whitespace-pre-line break-words px-2 py-1.5", grouped && ci === 0 && toneOf(g.who).rows)}>
                    {c.type === "risk" ? (
                      <RiskBall value={v} empty="—" />
                    ) : c.type === "radio" ? (
                      v === "yes" ? "✓" : ""
                    ) : c.type === "choice" ? (
                      (c.options?.find((o) => o.key === v)?.label ?? "")
                    ) : c.type === "date" && v ? (
                      formatDate(v, dateFormat, timeZone)
                    ) : (
                      (v ?? "")
                    )}
                    {c.key === table.suggest && extraByRow?.[row._id]}
                  </td>
                );
              })}
            </tr>
          ))}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}
