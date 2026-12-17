"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import { Modal } from "@/components/app-shell/modal";
import { selectClass } from "@/components/app-shell/form-parts";
import { cn } from "@/lib/utils";
import { CONSEQUENCES, LIKELIHOODS, RISK_COLOURS, levelAt, riskKey, riskLevelOf, splitRisk } from "@/lib/forms/risk-matrix";
import { newRowId, rowIsEmpty, rowsOf } from "@/lib/forms/table";
import type { DateFormat } from "@/lib/date-format";
import { formatDate } from "@/lib/date-format";
import type { TableColumn, TableDef, TableRow } from "@/lib/forms/types";

// The "table" question on the sheet (docs/base-medical-condition.md; Irene, 22/11/2026: tables with a header, a bin on
// the right, always an empty line at the end, cells that grow with their text). Written (TableInput) or read (TableView).

const cellInput =
  "block w-full rounded-md border border-transparent bg-transparent px-2 py-1.5 text-sm hover:border-nq-line focus:border-input focus:bg-white focus:outline-none focus-visible:ring-1 focus-visible:ring-ring";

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

/** A table to fill in: the rows, a trash on each, and an empty line at the end that becomes a row when written in. */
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
  const [blankId, setBlankId] = useState(() => newRowId());
  const [picking, setPicking] = useState<{ id: string; col: string } | null>(null);
  const edit = table.edit !== false;
  const total = table.columns.reduce((n, c) => n + (c.width ?? 3), 0);
  const last = rows[rows.length - 1];
  const shown: TableRow[] = edit && !(last && rowIsEmpty(table, last)) ? [...rows, { _id: blankId } as TableRow] : rows;
  const isBlank = (id: string) => !rows.some((r) => r._id === id);

  function setCell(id: string, col: TableColumn, v: string) {
    const exists = rows.some((r) => r._id === id);
    let next: TableRow[];
    if (!exists) {
      next = [...rows, { _id: id, [col.key]: v } as TableRow];
      setBlankId(newRowId());
    } else {
      next = rows.map((r) => {
        if (r._id === id) return { ...r, [col.key]: v } as TableRow;
        // The parent who gets the plan: only one row.
        if (col.type === "radio" && v === "yes") return { ...r, [col.key]: "" } as TableRow;
        return r;
      });
    }
    if (!exists && col.type === "radio" && v === "yes") {
      next = next.map((r) => (r._id === id ? r : ({ ...r, [col.key]: "" } as TableRow)));
    }
    onChange(next);
  }

  const pickedRow = picking ? shown.find((r) => r._id === picking.id) : undefined;

  return (
    <div className="overflow-x-auto sm:col-span-2">
      <table className="w-full table-fixed text-sm">
        <thead>
          <tr className="border-b border-nq-line text-left text-[13px] text-nq-ink3">
            {table.columns.map((c) => (
              <th key={c.key} style={widthStyle(c, total)} className="px-2 py-1.5 font-normal">
                {c.label}
              </th>
            ))}
            {edit && <th className="w-9" aria-label="Remove" />}
          </tr>
        </thead>
        <tbody>
          {shown.map((row) => {
            const blank = isBlank(row._id);
            return (
              <tr key={row._id} className="border-b border-nq-line align-top last:border-0">
                {table.columns.map((c, ci) => (
                  <td key={c.key} className="p-0.5">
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
                        className={cn(selectClass, "h-8 border-transparent bg-transparent shadow-none hover:border-input")}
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
                        className="w-full rounded-md px-2 py-1.5 text-left text-sm hover:bg-nq-hover"
                      >
                        <RiskBall value={row[c.key]} />
                      </button>
                    ) : c.type === "radio" ? (
                      <label className="flex justify-center py-1.5">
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
                        placeholder={blank && ci === 0 ? "Write here to add a line" : undefined}
                        onChange={(e) => setCell(row._id, c, e.target.value)}
                        className={cellInput}
                      />
                    )}
                  </td>
                ))}
                {edit && (
                  <td className="p-0.5 text-center">
                    {!blank && (
                      <button
                        type="button"
                        aria-label="Remove this row"
                        onClick={() => onChange(rows.filter((r) => r._id !== row._id))}
                        className="rounded p-1.5 text-nq-ink3 hover:bg-nq-hover hover:text-nq-bad"
                      >
                        <Trash2 className="size-4" strokeWidth={1.75} />
                      </button>
                    )}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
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
  value,
  dateFormat,
  timeZone,
  fresh,
  extraByRow,
}: {
  table: TableDef;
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
  return (
    <div className="overflow-x-auto sm:col-span-2">
      <table className="w-full table-fixed text-sm">
        <thead>
          <tr className="border-b border-nq-line text-left text-[13px] text-nq-ink3">
            {table.columns.map((c) => (
              <th key={c.key} style={widthStyle(c, total)} className="px-2 py-1.5 font-normal">
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row._id} className={cn("border-b border-nq-line align-top last:border-0", fresh?.has(row._id) && "bg-yellow-50")}>
              {table.columns.map((c) => {
                const v = row[c.key];
                return (
                  <td key={c.key} className="whitespace-pre-line break-words px-2 py-1.5">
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
        </tbody>
      </table>
    </div>
  );
}
