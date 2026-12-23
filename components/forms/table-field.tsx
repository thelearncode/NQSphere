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
// the right, cells that grow with their text). Written (TableInput) or read (TableView), with no box around it: while it
// is written, a fine line between rows and a button to add one; read, each value in its soft grey field and no lines. On a
// phone each row stacks, its short cells two by two (Irene, 23/12/2026; docs/base-diseno.md "Formularios compactos").

const cellInput = "block w-full rounded-md border border-input bg-white px-2.5 py-1.5 text-sm shadow-sm";

/** A table inside a section, with its name as a subtitle: no box. */
export function TableGroup({
  title,
  required,
  read,
  children,
}: {
  /** Empty when the name is already said (the title of the section, or the first column). */
  title: string;
  required?: boolean;
  /** Read: no line under the name. */
  read?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="w-full min-w-0">
      {title && (
        <p className={cn("mb-2 pt-1 text-sm font-bold text-nq-area", !read && "border-b border-nq-line pb-1")}>
          {title}
          {required && !read && <span className="text-nq-bad"> *</span>}
        </p>
      )}
      {children}
    </div>
  );
}

/** The name of a column. `under`: the name of the table written above it, not said again. */
const headOf = (c: TableColumn, under: string | undefined) => (c.label !== under ? c.label : c.key === "name" ? "Name" : "");

// On a phone a row stacks: its first cell and the long texts take the line, the rest go two by two.
const phoneRow = "max-sm:grid max-sm:grid-cols-2 max-sm:gap-x-2.5 max-sm:py-1.5";
const phoneCell = (c: TableColumn, first: boolean) => cn("max-sm:block max-sm:p-0 max-sm:py-1", (first || c.type === "long_text") && "max-sm:col-span-2");

function AddLine({ who, onClick }: { who?: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mt-1 inline-flex items-center gap-1 rounded-lg border-[1.5px] border-dashed border-[#c3c1b7] px-3 py-1.5 text-[13px] font-semibold text-nq-area hover:bg-nq-areabg"
    >
      <Plus className="size-3.5" strokeWidth={2} /> {who ? `Add a line for ${who}` : "Add a line"}
    </button>
  );
}

/** One tone for each person of a "Who | Will" table (not red or orange: those are for warnings). */
const WHO_TONES: Record<string, { head: string; rows: string }> = {
  Educator: { head: "text-nq-acc", rows: "border-l-[3px] border-nq-acc" },
  Supervisor: { head: "text-violet-700", rows: "border-l-[3px] border-violet-400" },
  Parents: { head: "text-emerald-700", rows: "border-l-[3px] border-emerald-500" },
};
const toneOf = (who: string) => WHO_TONES[who] ?? { head: "text-nq-ink2", rows: "border-l-[3px] border-nq-line2" };

/** A text box that grows with its text (no scroll). */
export function AutoText({
  id,
  value,
  onChange,
  label,
  className,
}: {
  id?: string;
  value: string;
  onChange: (v: string) => void;
  /** For a box with no name of its own on screen. */
  label?: string;
  className?: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let width = -1;
    const fit = () => {
      // Folded away: it is measured when it comes back (its width changes then).
      if (!el.offsetParent) return;
      el.style.height = "auto";
      el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
    };
    fit();
    const seen = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width === width) return;
      width = entry.contentRect.width;
      fit();
    });
    seen.observe(el);
    return () => seen.disconnect();
  }, [value]);
  return (
    <textarea
      ref={ref}
      id={id}
      rows={1}
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cn(cellInput, "resize-none overflow-hidden", className)}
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
  headed = true,
}: {
  table: TableDef;
  label: string;
  value: unknown;
  onChange: (rows: TableRow[]) => void;
  /** The name of the table is written above it, so a column does not say it again. */
  headed?: boolean;
}) {
  const rows = rowsOf(value);
  const [picking, setPicking] = useState<{ id: string; col: string } | null>(null);
  const edit = table.edit !== false;
  const total = table.columns.reduce((n, c) => n + (c.width ?? 3), 0);
  // "Who | Will": a block for each person, each with its own button (Who comes written).
  const grouped = isByWho(table);
  const groups = grouped ? byWho(rows, edit) : [{ who: "", rows }];
  const columns = grouped ? table.columns.filter((c) => c.key !== "who") : table.columns;
  const under = headed ? label : undefined;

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
    <div className="w-full overflow-x-auto">
      {(rows.length > 0 || grouped) && (
        <table className="w-full table-fixed text-sm max-sm:block">
          {/* The widths, said here: in a "Who | Will" table the first row drawn is the name of a block, not the headers. */}
          <colgroup className="max-sm:hidden">
            {columns.map((c) => (
              <col key={c.key} style={grouped ? undefined : widthStyle(c, total)} />
            ))}
            {edit && <col className="w-9" />}
          </colgroup>
          {/* "Who | Will": the name of each block is the heading; a lone "Will" over them says nothing (Irene, 22/12/2026). */}
          <thead className={cn("max-sm:hidden", grouped && columns.length === 1 && groups.every((g) => g.who) && "sr-only")}>
            <tr className="text-left text-[12.5px] text-nq-ink">
              {columns.map((c) => (
                <th key={c.key} style={widthStyle(c, total)} className="px-1 pb-1 font-semibold first:pl-0">
                  {headOf(c, under)}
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
                    <th colSpan={columnsFor(g.who).length + (edit ? 1 : 0)} scope="rowgroup" className={cn("pb-0.5 pt-2.5 text-left text-[13px] font-bold max-sm:block", toneOf(g.who).head)}>
                      {g.who || "Nobody yet"}
                    </th>
                  </tr>
                )}
                {g.rows.map((row, ri) => (
                  <tr key={row._id} className={cn("align-top max-sm:relative", phoneRow, ri > 0 && "border-t border-nq-line")}>
                    {columnsFor(g.who).map((c, ci) => (
                      <td
                        key={c.key}
                        className={cn(
                          "p-1",
                          phoneCell(c, ci === 0),
                          grouped && ci === 0 ? cn("pl-2.5 max-sm:pl-2.5", toneOf(g.who).rows) : "first:pl-0",
                          // Room for the bin, which sits in the corner of the row on a phone.
                          ci === 0 && edit && "max-sm:pr-9",
                        )}
                      >
                        <span aria-hidden className="mb-0.5 block text-xs font-semibold text-nq-ink sm:hidden">
                          {headOf(c, under) || label}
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
                            className={cn(cellInput, "rounded-[10px] border-[1.5px] border-[#c3c1b7] text-left hover:bg-nq-hover")}
                          >
                            <RiskBall value={row[c.key]} />
                          </button>
                        ) : c.type === "check" ? (
                          <label className="flex h-9 items-center">
                            <input
                              type="checkbox"
                              aria-label={`${c.label}: ${row.name ?? ""}`}
                              checked={row[c.key] === "yes"}
                              onChange={(e) => setCell(row._id, c, e.target.checked ? "yes" : "")}
                              className="size-4 cursor-pointer accent-nq-area"
                            />
                          </label>
                        ) : c.type === "radio" ? (
                          <label className="flex h-9 items-center">
                            <input
                              type="radio"
                              name={`${label}-${c.key}`}
                              aria-label={`${c.label}: ${row.name ?? ""}`}
                              checked={row[c.key] === "yes"}
                              onChange={() => setCell(row._id, c, "yes")}
                              onClick={() => row[c.key] === "yes" && setCell(row._id, c, "")}
                              className="size-4 cursor-pointer accent-nq-area"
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
                      <td className="p-1 text-center max-sm:absolute max-sm:right-0 max-sm:top-1 max-sm:p-0">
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
                    <td colSpan={columns.length + 1} className="pb-2 pt-1 max-sm:block">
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
      {!edit && rows.length === 0 && <p className="text-[13px] text-nq-ink3">Nothing here.</p>}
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

/** A cell as it is read (a risk level is drawn apart, with its ball). */
function cellText(c: TableColumn, v: string | undefined, dateFormat: DateFormat, timeZone: string) {
  if (c.type === "radio" || c.type === "check") return v === "yes" ? "✓" : "";
  if (c.type === "choice") return c.options?.find((o) => o.key === v)?.label ?? "";
  if (c.type === "date" && v) return formatDate(v, dateFormat, timeZone);
  return v ?? "";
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
  headed = true,
}: {
  table: TableDef;
  /** The name of the table. */
  label?: string;
  value: unknown;
  dateFormat: DateFormat;
  timeZone: string;
  fresh?: Set<string>;
  /** Under the suggest column of a row: its pending suggestion (a note, a button). */
  extraByRow?: Record<string, React.ReactNode>;
  /** The name of the table is written above it, so a column does not say it again. */
  headed?: boolean;
}) {
  const rows = rowsOf(value).filter((r) => !rowIsEmpty(table, r));
  if (rows.length === 0) return <p className="text-[13px] text-nq-ink3">Nothing here.</p>;
  const total = table.columns.reduce((n, c) => n + (c.width ?? 3), 0);
  // "Who | Will": a block for each person; the name heads it.
  const grouped = isByWho(table);
  const groups = grouped ? byWho(rows) : [{ who: "", rows }];
  const columns = grouped ? table.columns.filter((c) => c.key !== "who") : table.columns;
  const under = headed ? label : undefined;
  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full table-fixed text-sm max-sm:block">
        <thead className={cn("max-sm:hidden", grouped && columns.length === 1 && groups.every((g) => g.who) && "sr-only")}>
          <tr className="text-left text-[12.5px] text-nq-ink3">
            {columns.map((c) => (
              <th key={c.key} style={widthStyle(c, total)} className="px-1 pb-0.5 font-medium first:pl-0">
                {headOf(c, under)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="max-sm:block">
          {groups.map((g) => (
            <Fragment key={g.who}>
              {grouped && g.who && (
                <tr className="max-sm:block">
                  <th colSpan={columns.length} scope="rowgroup" className={cn("pb-0.5 pt-2.5 text-left text-[13px] font-bold max-sm:block", toneOf(g.who).head)}>
                    {g.who}
                  </th>
                </tr>
              )}
              {g.rows.map((row) => (
                <tr key={row._id} className={cn("align-top", phoneRow)}>
                  {columns.map((c, ci) => (
                    <td key={c.key} className={cn("px-1 py-[3px] first:pl-0 last:pr-0", phoneCell(c, ci === 0))}>
                      <span aria-hidden className="mb-0.5 block text-xs font-medium text-nq-ink3 sm:hidden">
                        {headOf(c, under) || label}
                      </span>
                      <div className={cn("nq-value whitespace-pre-line", fresh?.has(row._id) && "bg-yellow-100")}>
                        {c.type === "risk" ? <RiskBall value={row[c.key]} empty="—" /> : cellText(c, row[c.key], dateFormat, timeZone) || "—"}
                      </div>
                      {c.key === table.suggest && extraByRow?.[row._id]}
                    </td>
                  ))}
                </tr>
              ))}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}
