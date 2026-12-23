"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowDown, ArrowUp, ArrowUpDown, Columns3, Download, ListFilter, Printer, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/app-shell/page-parts";
import { downloadCsv, printTable, type OutputTable } from "@/components/list/list-output";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/app-shell/modal";
import { FormError } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { saveColumnChoice } from "@/lib/list/column-actions";
import { inChosenOrder, NO_CHOICE, type ColumnChoice } from "@/lib/list/column-choice";

// THE list of the app (Irene, 05/12/2026; docs/base-listas.md). Every list (one row per thing, with columns), also the
// small ones inside a file, is this component: every column sorts and filters from its header in the same way, and the
// search box looks in every column. Only grids of tick boxes (Who works with whom) are not lists.
// A screen only says its columns and, per row, the value of each cell and what it shows. It works with what is already
// loaded (instant, fine for a few thousand rows); a list that grows to many thousands will filter in the database.
// What is sorted and filtered goes in the address of the page (replaceState): back from a file, the list is as it was,
// and a link can open a list already filtered.

export type ListColumn = {
  key: string;
  /** "" = a column of buttons: it does not sort, filter or search. */
  label: string;
  /** date: the value is YYYY-MM-DD (the person's day); the filter groups it by month. */
  type?: "text" | "number" | "date";
  align?: "left" | "right";
  /** Extra classes for the cells (a width, say). */
  className?: string;
  /** Only shown in the list's usual order (nothing sorted or filtered): the buttons that move rows up and down. */
  usualOrderOnly?: boolean;
  /**
   * Hidden at first: not shown in the list and not printed, only in Export to Excel, until the person shows it with
   * Columns (Irene, 05/12/2026: "en el csv deberían bajarse todos
   * los campos… al imprimir no se pueda, pero en el excel pon todos"). The rows that go out are still the ones the list
   * shows (its filters, search and sort).
   */
  exportOnly?: boolean;
};

export type ListCell = {
  /** What it sorts and filters by. Several for a cell like Roles: a row is in if any of them is ticked. */
  value?: string | number | null | string[];
  /** What it shows; by default the value as text. */
  show?: React.ReactNode;
  /** More text the search box looks in: the email under a name, a date as the person sees it. */
  also?: string;
  /** How it reads in Export and Print (a date as the person sees it); by default the value. */
  text?: string;
};

export type ListRow = {
  id: string;
  cells: Record<string, ListCell>;
  onClick?: () => void;
  className?: string;
  /** Anything else the row listens to: double click, right click, drag (Shared Files). */
  rowProps?: React.HTMLAttributes<HTMLTableRowElement> & { draggable?: boolean };
};

type Sort = { key: string; dir: 1 | -1 } | null;
type State = { sort: Sort; q: string; text: Record<string, string>; picked: Record<string, string[]> };

const EMPTY = "(empty)";
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** The labels of a cell's values, as the filter lists them (a date: its month). */
function labelsOf(column: ListColumn, cell: ListCell | undefined): string[] {
  const v = cell?.value;
  const list = Array.isArray(v) ? v : [v];
  const labels = list
    .filter((x) => x !== null && x !== undefined && x !== "")
    .map((x) => {
      if (column.type === "date") {
        const [y, m] = String(x).split("-");
        return MONTHS[Number(m) - 1] ? `${MONTHS[Number(m) - 1]} ${y}` : String(x);
      }
      return String(x);
    });
  return labels.length ? labels : [EMPTY];
}

/** A cell as text, for Export and Print. */
function cellText(cell: ListCell | undefined): string {
  if (cell?.text !== undefined) return cell.text;
  const v = cell?.value;
  if (v === null || v === undefined) return "";
  return Array.isArray(v) ? v.join(", ") : String(v);
}

/** The key a cell sorts by. */
function sortKey(cell: ListCell | undefined): string | number | null {
  const v = cell?.value;
  if (v === null || v === undefined || v === "") return null;
  if (Array.isArray(v)) return v.length ? v.join(", ") : null;
  return v;
}

// ---- The state in the address: <id>.sort=key or -key, <id>.q=..., <id>.t.<col>=text, <id>.f.<col>=value (several).

function parse(params: URLSearchParams, id: string): State {
  const state: State = { sort: null, q: "", text: {}, picked: {} };
  const p = `${id}.`;
  params.forEach((value, name) => {
    if (!name.startsWith(p)) return;
    const rest = name.slice(p.length);
    if (rest === "sort" && value) state.sort = value.startsWith("-") ? { key: value.slice(1), dir: -1 } : { key: value, dir: 1 };
    else if (rest === "q") state.q = value;
    else if (rest.startsWith("t.")) state.text[rest.slice(2)] = value;
    else if (rest.startsWith("f.")) (state.picked[rest.slice(2)] ??= []).push(value);
  });
  return state;
}

function toParams(state: State, id: string): [string, string][] {
  const out: [string, string][] = [];
  if (state.sort) out.push([`${id}.sort`, `${state.sort.dir === -1 ? "-" : ""}${state.sort.key}`]);
  if (state.q) out.push([`${id}.q`, state.q]);
  for (const [k, v] of Object.entries(state.text)) if (v) out.push([`${id}.t.${k}`, v]);
  for (const [k, list] of Object.entries(state.picked)) for (const v of list) out.push([`${id}.f.${k}`, v]);
  return out;
}

const keyOf = (pairs: [string, string][]) => new URLSearchParams(pairs).toString();

function ownPairs(params: URLSearchParams, id: string): [string, string][] {
  const out: [string, string][] = [];
  params.forEach((value, name) => {
    if (name.startsWith(`${id}.`)) out.push([name, value]);
  });
  return out;
}

const STORE = "nq.list:";

/** The sort and filters a page's lists were left with (for the "back" link of a file: components/app-shell/back-link). */
export function listAddressOf(path: string): string {
  try {
    return window.sessionStorage.getItem(STORE + path) ?? "";
  } catch {
    return "";
  }
}

function remember() {
  try {
    window.sessionStorage.setItem(STORE + window.location.pathname, window.location.search.slice(1));
  } catch {
    // Without sessionStorage the back link opens the list as new; nothing else changes.
  }
}

/** A screen that keeps something of its own in the address (the area tab of Procedures) asks to remember it too. */
export function rememberAddress() {
  remember();
}

function writeAddress(state: State, id: string) {
  const params = new URLSearchParams(window.location.search);
  for (const name of [...params.keys()]) if (name.startsWith(`${id}.`)) params.delete(name);
  for (const [name, value] of toParams(state, id)) params.append(name, value);
  const qs = params.toString();
  window.history.replaceState(window.history.state, "", `${window.location.pathname}${qs ? `?${qs}` : ""}${window.location.hash}`);
  remember();
}

/**
 * A list with sort and filter in every column header, a search box over every column, the filters as chips and how
 * many rows are shown. `id` names the list in the address: unique on its page (two lists on one page, two ids).
 */
export function DataList({
  id,
  columns: allColumns,
  rows,
  empty,
  noun = ["row", "rows"],
  actions,
  search = true,
  selection,
  output,
  onShown,
}: {
  id: string;
  columns: ListColumn[];
  rows: ListRow[];
  /** What it says when there are no rows at all. */
  empty: React.ReactNode;
  /** How to count the rows: ["person", "people"]. */
  noun?: [string, string];
  /** Buttons on the right of the search box ("Add person"). */
  actions?: React.ReactNode;
  /** false only where a search box makes no sense; the header still sorts and filters. */
  search?: boolean;
  /** Told which rows are shown, for totals outside the list that follow its filters (Platform → AI usage). */
  onShown?: (ids: string[]) => void;
  /**
   * A tick on every row, to choose some of them (Irene, 07/12/2026: the parents of a Growth Plan round). The tick in the
   * header ticks or unticks the rows the list SHOWS (after the filters and the search), so "all except three" is a few
   * clicks. The ones in `disabled` are greyed and are never ticked. The list only reports; the screen keeps the choice.
   */
  selection?: {
    selected: Set<string>;
    disabled?: Set<string>;
    onChange: (next: Set<string>) => void;
  };
  /**
   * Shows Export and Print: they take the rows as the list shows them (filters, search, sort). title and lines head the
   * paper; fileName names the file (Irene, 05/12/2026, docs/base-reports.md).
   */
  output?: {
    title: string;
    lines?: string[];
    fileName: string;
    /**
     * The Columns button: each person chooses which columns she shows (and so prints); Export always takes them all
     * (Irene, 05/12/2026). listKey names the list; saved is what she chose before (lib/list/columns.ts).
     */
    columns?: { listKey: string; saved: ColumnChoice | null };
  };
}) {
  // What the person chose with Columns; a column she never touched keeps the list's own choice.
  const [choice, setChoice] = useState<ColumnChoice>(output?.columns?.saved ?? NO_CHOICE);
  // The window: every column in its order, with its tick.
  const [choosing, setChoosing] = useState<{ keys: string[]; show: Record<string, boolean> } | null>(null);
  const saving = useAction();
  const isShown = (c: ListColumn) => !c.label || (choice.show[c.key] ?? !c.exportOnly);
  // Columns with a name in her order; button columns (no name) stay at the end.
  const ordered = [...inChosenOrder(allColumns.filter((c) => c.label), choice.order), ...allColumns.filter((c) => !c.label)];
  const columns = ordered.filter(isShown);
  const choosable = ordered.filter((c) => c.label);
  const labelOf = new Map(choosable.map((c) => [c.key, c.label]));
  const params = useSearchParams();
  const urlKey = keyOf(ownPairs(params, id));
  const [state, setState] = useState<State>(() => parse(params, id));
  // What this list wrote in the address: when the address catches up, it is not a change from outside.
  const [written, setWritten] = useState<string[]>([urlKey]);
  const [seen, setSeen] = useState(urlKey);
  if (urlKey !== seen) {
    setSeen(urlKey);
    if (!written.includes(urlKey)) {
      setState(parse(params, id));
      setWritten([urlKey]);
    }
  }
  const [open, setOpen] = useState<{ key: string; x: number; y: number } | null>(null);
  // The list as it is opened (from the menu: clean) is what the back link of a file returns to.
  // Any change of the address counts, also a view the screen keeps in it (Growth Plans: ?show=closed).
  const address = params.toString();
  useEffect(() => remember(), [address]);

  function update(next: State) {
    setState(next);
    setWritten((w) => [...w.slice(-30), keyOf(toParams(next, id))]);
    writeAddress(next, id);
  }

  const dataColumns = columns.filter((c) => c.label);
  const colByKey = new Map(columns.map((c) => [c.key, c]));

  const passesColumn = (row: ListRow, c: ListColumn) => {
    const text = (state.text[c.key] ?? "").trim().toLowerCase();
    const picked = state.picked[c.key] ?? [];
    if (!text && !picked.length) return true;
    const labels = labelsOf(c, row.cells[c.key]);
    if (text && !labels.some((l) => l.toLowerCase().includes(text))) return false;
    if (picked.length && !labels.some((l) => picked.includes(l))) return false;
    return true;
  };
  const q = state.q.trim().toLowerCase();
  const passesSearch = (row: ListRow) =>
    !q ||
    dataColumns.some((c) => {
      const cell = row.cells[c.key];
      const labels = labelsOf(c, cell).filter((l) => l !== EMPTY);
      return [...labels, cell?.also ?? ""].join(" ").toLowerCase().includes(q);
    });
  const passes = (row: ListRow, skip?: string) =>
    passesSearch(row) && dataColumns.every((c) => c.key === skip || passesColumn(row, c));

  const sortColumn = state.sort ? colByKey.get(state.sort.key) : undefined;
  const shown = rows.filter((r) => passes(r));
  if (state.sort && sortColumn) {
    const { key, dir } = state.sort;
    shown.sort((a, b) => {
      const x = sortKey(a.cells[key]);
      const y = sortKey(b.cells[key]);
      if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1; // empty always last
      const c = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true, sensitivity: "base" });
      return c * dir;
    });
  }

  const shownKey = onShown ? shown.map((r) => r.id).join("\n") : "";
  useEffect(() => onShown?.(shownKey ? shownKey.split("\n") : []), [onShown, shownKey]);

  const tickable = selection ? shown.filter((r) => !selection.disabled?.has(r.id)) : [];
  const tickedShown = selection ? tickable.filter((r) => selection.selected.has(r.id)).length : 0;
  const isActive = (k: string) => Boolean((state.text[k] ?? "").trim() || (state.picked[k] ?? []).length);
  const anyFilter = dataColumns.some((c) => isActive(c.key));
  const usualOrder = !state.sort && !anyFilter && !q;

  const cycleSort = (key: string) =>
    update({
      ...state,
      sort: !state.sort || state.sort.key !== key ? { key, dir: 1 } : state.sort.dir === 1 ? { key, dir: -1 } : null,
    });
  const clearColumn = (key: string) => {
    const text = { ...state.text };
    const picked = { ...state.picked };
    delete text[key];
    delete picked[key];
    update({ ...state, text, picked });
  };
  const clearAll = () => {
    setOpen(null);
    update({ sort: state.sort, q: "", text: {}, picked: {} });
  };

  const total = rows.length;
  const word = total === 1 ? noun[0] : noun[1];
  const openColumn = open ? colByKey.get(open.key) : undefined;

  const filterLines = [
    ...dataColumns.filter((c) => isActive(c.key)).map((c) => {
      const text = (state.text[c.key] ?? "").trim();
      const picked = state.picked[c.key] ?? [];
      return `${c.label}: ${[text && `contains "${text}"`, picked.length > 0 && picked.join(", ")].filter(Boolean).join(" and ")}`;
    }),
    ...(q ? [`Search: ${state.q.trim()}`] : []),
  ];
  // Export takes every column, also the ones only for Excel; Print takes what the list shows.
  const table = (forExcel = false): OutputTable => {
    const out = forExcel ? choosable : dataColumns;
    return {
      title: output?.title ?? "",
      lines: [
        ...(output?.lines ?? []),
        ...(filterLines.length ? [`Filtered by ${filterLines.join(" · ")}`] : []),
        ...(state.sort && sortColumn ? [`Sorted by ${sortColumn.label}${state.sort.dir === -1 ? " (descending)" : ""}`] : []),
      ],
      headers: out.map((c) => c.label),
      rows: shown.map((r) => out.map((c) => cellText(r.cells[c.key]))),
      count: `${shown.length} ${shown.length === 1 ? noun[0] : noun[1]}`,
    };
  };
  const outputButton = "inline-flex items-center gap-1.5 rounded-lg border border-nq-line2 bg-white px-3 h-9 text-[13px] hover:bg-nq-hover disabled:opacity-50";

  return (
    <div>
      {(search || actions || output) && (
        <div className="mb-3 flex flex-wrap items-center gap-2.5">
          {search && (
            <div className="relative w-72">
              <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-nq-ink3" strokeWidth={1.75} />
              <Input
                value={state.q}
                onChange={(e) => update({ ...state, q: e.target.value })}
                placeholder="Search in every column"
                aria-label="Search in every column"
                className="bg-white pl-8"
              />
            </div>
          )}
          {(actions || output) && (
            <div className="ml-auto flex flex-wrap items-center gap-2 [&>a]:h-9 [&>button]:h-9">
              {output && (
                <>
                  <button
                    type="button"
                    className={outputButton}
                    disabled={shown.length === 0}
                    onClick={() => downloadCsv(table(true), output.fileName)}
                    title={
                      choosable.some((c) => !isShown(c))
                        ? "Download the rows the list shows, with every column, as a file that opens in Excel"
                        : "Download what the list shows, as a file that opens in Excel"
                    }
                  >
                    <Download className="size-4" strokeWidth={1.75} />
                    Export to Excel
                  </button>
                  <button
                    type="button"
                    className={outputButton}
                    disabled={shown.length === 0}
                    onClick={() => printTable(table())}
                    title="Print what the list shows (or save it as PDF)"
                  >
                    <Printer className="size-4" strokeWidth={1.75} />
                    Print
                  </button>
                  {output.columns && (
                    <button
                      type="button"
                      className={outputButton}
                      onClick={() => {
                        saving.setError(null);
                        setChoosing({
                          keys: choosable.map((c) => c.key),
                          show: Object.fromEntries(choosable.map((c) => [c.key, isShown(c)])),
                        });
                      }}
                      title="Choose the columns the list shows and prints. Export to Excel always has them all."
                    >
                      <Columns3 className="size-4" strokeWidth={1.75} />
                      Columns
                    </button>
                  )}
                </>
              )}
              {actions}
            </div>
          )}
        </div>
      )}

      {(anyFilter || q) && (
        <div className="mb-3 flex flex-wrap items-center gap-1.5">
          {dataColumns.filter((c) => isActive(c.key)).map((c) => {
            const text = (state.text[c.key] ?? "").trim();
            const picked = state.picked[c.key] ?? [];
            const what = [text && `contains "${text}"`, picked.length > 0 && picked.join(", ")].filter(Boolean).join(" and ");
            return (
              <Chip key={c.key} label={c.label} what={what} onRemove={() => clearColumn(c.key)} />
            );
          })}
          {q && <Chip label="Search" what={state.q.trim()} onRemove={() => update({ ...state, q: "" })} />}
          <button type="button" onClick={clearAll} className="ml-1 text-[12.5px] text-nq-ink3 hover:text-nq-ink hover:underline">
            Clear all
          </button>
        </div>
      )}

      <Panel className="overflow-x-auto px-0 py-0">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-nq-line text-left text-xs text-nq-ink3">
              {selection && (
                <th className="w-9 py-2.5 pl-5 pr-1">
                  <input
                    type="checkbox"
                    aria-label="Tick or untick the rows shown"
                    title="Tick or untick the rows shown"
                    checked={tickable.length > 0 && tickedShown === tickable.length}
                    ref={(el) => {
                      if (el) el.indeterminate = tickedShown > 0 && tickedShown < tickable.length;
                    }}
                    disabled={tickable.length === 0}
                    onChange={(e) => {
                      const next = new Set(selection.selected);
                      for (const r of tickable) {
                        if (e.target.checked) next.add(r.id);
                        else next.delete(r.id);
                      }
                      selection.onChange(next);
                    }}
                    className="size-4 accent-nq-acc"
                  />
                </th>
              )}
              {columns.map((c, i) => {
                const edge = i === 0 && !selection ? "pl-5 pr-3" : i === columns.length - 1 ? "pl-3 pr-5" : "px-3";
                if (!c.label) return <th key={c.key} className={cn(edge, "py-2.5", c.className)} />;
                const sorted = state.sort?.key === c.key ? state.sort.dir : 0;
                const SortIcon = sorted === 1 ? ArrowUp : sorted === -1 ? ArrowDown : ArrowUpDown;
                const picked = (state.picked[c.key] ?? []).length;
                return (
                  <th key={c.key} className={cn(edge, "group whitespace-nowrap py-1.5 font-normal", c.className)}>
                    <span className={cn("flex items-center gap-0.5", c.align === "right" && "justify-end")}>
                      <button
                        type="button"
                        onClick={() => cycleSort(c.key)}
                        title="Sort"
                        className={cn(
                          "-ml-1.5 inline-flex items-center gap-1 rounded-md px-1.5 py-1 hover:bg-nq-page hover:text-nq-ink",
                          sorted !== 0 && "font-medium text-nq-ink",
                        )}
                      >
                        {c.label}
                        <SortIcon
                          className={cn("size-3.5", sorted !== 0 ? "text-nq-acc" : "opacity-0 group-hover:opacity-50")}
                          strokeWidth={2}
                        />
                      </button>
                      <button
                        type="button"
                        title="Filter"
                        aria-label={`Filter ${c.label}`}
                        onClick={(e) => {
                          const r = e.currentTarget.getBoundingClientRect();
                          setOpen(open?.key === c.key ? null : { key: c.key, x: r.left, y: r.bottom + 4 });
                        }}
                        className={cn(
                          "inline-flex items-center gap-0.5 rounded-md px-1 py-1 text-[11px]",
                          isActive(c.key)
                            ? "bg-nq-acc text-white"
                            : "opacity-50 hover:bg-nq-page hover:text-nq-ink hover:opacity-100 group-hover:opacity-100",
                        )}
                      >
                        <ListFilter className="size-3.5" strokeWidth={2} />
                        {picked > 0 && picked}
                      </button>
                    </span>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {shown.map((row) => (
              <tr
                key={row.id}
                onClick={row.onClick}
                {...row.rowProps}
                className={cn(
                  "border-b border-nq-line last:border-b-0 hover:bg-nq-page",
                  (row.onClick || row.rowProps?.onClick) && "cursor-pointer",
                  row.className,
                )}
              >
                {selection && (
                  <td className="w-9 py-3 pl-5 pr-1">
                    <input
                      type="checkbox"
                      aria-label="Tick this row"
                      disabled={selection.disabled?.has(row.id)}
                      checked={selection.selected.has(row.id)}
                      onChange={() => {
                        const next = new Set(selection.selected);
                        if (next.has(row.id)) next.delete(row.id);
                        else next.add(row.id);
                        selection.onChange(next);
                      }}
                      className="size-4 accent-nq-acc"
                    />
                  </td>
                )}
                {columns.map((c, i) => {
                  const edge = i === 0 && !selection ? "pl-5 pr-3" : i === columns.length - 1 ? "pl-3 pr-5" : "px-3";
                  const cell = row.cells[c.key];
                  const hidden = c.usualOrderOnly && !usualOrder;
                  return (
                    <td key={c.key} className={cn(edge, "py-3", c.align === "right" && "text-right", c.className)}>
                      {hidden ? null : cell?.show !== undefined ? cell.show : sortKey(cell) ?? ""}
                    </td>
                  );
                })}
              </tr>
            ))}
            {shown.length === 0 && (
              <tr>
                <td colSpan={columns.length + (selection ? 1 : 0)} className="px-5 py-8 text-center text-nq-ink3">
                  {total === 0 ? (
                    empty
                  ) : (
                    <>
                      Nothing matches.{" "}
                      <button type="button" onClick={clearAll} className="text-nq-acc hover:underline">
                        Clear filters and search
                      </button>
                    </>
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Panel>
      <p className="mt-2.5 text-xs text-nq-ink3 empty:hidden">
        {total > 0 && (
          <>
            {shown.length === total ? `${total} ${word}` : `${shown.length} of ${total} ${word}`}
            {selection && ` · ${selection.selected.size} ticked`}
            {state.sort && sortColumn && ` · sorted by ${sortColumn.label}`}
            {!usualOrder && columns.some((c) => c.usualOrderOnly) && " · clear the sort, filters and search to change the order"}
          </>
        )}
      </p>

      {open && openColumn && (
        <FilterWindow
          column={openColumn}
          at={open}
          state={state}
          rows={rows}
          passes={passes}
          onClose={() => setOpen(null)}
          onSort={(dir) => update({ ...state, sort: { key: openColumn.key, dir } })}
          onText={(text) => update({ ...state, text: { ...state.text, [openColumn.key]: text } })}
          onToggle={(label) => {
            const now = state.picked[openColumn.key] ?? [];
            const next = now.includes(label) ? now.filter((l) => l !== label) : [...now, label];
            update({ ...state, picked: { ...state.picked, [openColumn.key]: next } });
          }}
          onClear={() => clearColumn(openColumn.key)}
        />
      )}
      {output?.columns && (
        <Modal open={choosing !== null} onClose={() => setChoosing(null)} title="Columns">
          {choosing && (
            <div className="space-y-3.5">
              <p className="text-[13px] text-nq-ink2">
                Tick the columns to show and move them with the arrows. What you show is what prints, in this order.
                Export to Excel always has every column, in this order too.
              </p>
              <div className="max-h-[55vh] divide-y divide-nq-line overflow-y-auto rounded-lg border border-nq-line">
                {choosing.keys.map((key, i) => {
                  const move = (to: number) => {
                    const keys = [...choosing.keys];
                    keys.splice(to, 0, keys.splice(i, 1)[0]);
                    setChoosing({ ...choosing, keys });
                  };
                  const arrow = "rounded-md p-1 text-nq-ink3 hover:bg-nq-hover hover:text-nq-ink disabled:opacity-25";
                  return (
                    <div key={key} className="flex items-center gap-2 px-3 py-1.5 text-sm">
                      <label className="flex flex-1 items-start gap-2">
                        <input
                          type="checkbox"
                          className="mt-0.5"
                          checked={choosing.show[key] ?? false}
                          onChange={(e) => setChoosing({ ...choosing, show: { ...choosing.show, [key]: e.target.checked } })}
                        />
                        <span className={cn(!choosing.show[key] && "text-nq-ink3")}>{labelOf.get(key)}</span>
                      </label>
                      <button type="button" className={arrow} disabled={i === 0} onClick={() => move(i - 1)} aria-label={`Move ${labelOf.get(key)} up`}>
                        <ArrowUp className="size-3.5" strokeWidth={2} />
                      </button>
                      <button
                        type="button"
                        className={arrow}
                        disabled={i === choosing.keys.length - 1}
                        onClick={() => move(i + 1)}
                        aria-label={`Move ${labelOf.get(key)} down`}
                      >
                        <ArrowDown className="size-3.5" strokeWidth={2} />
                      </button>
                    </div>
                  );
                })}
              </div>
              <FormError message={saving.error} />
              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  className="mr-auto text-[13px] text-nq-acc hover:underline disabled:opacity-50"
                  disabled={saving.pending}
                  onClick={() =>
                    saving.run(
                      () => saveColumnChoice(output.columns!.listKey, null),
                      () => {
                        setChoice(NO_CHOICE);
                        setChoosing(null);
                      },
                    )
                  }
                >
                  Usual columns
                </button>
                <Button type="button" variant="outline" disabled={saving.pending} onClick={() => setChoosing(null)}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  disabled={saving.pending || !Object.values(choosing.show).some(Boolean)}
                  onClick={() => {
                    // Keep only what differs from the list's own choice, so new columns get theirs.
                    const usual = allColumns.filter((c) => c.label).map((c) => c.key);
                    const next: ColumnChoice = {
                      show: Object.fromEntries(
                        choosable.filter((c) => choosing.show[c.key] !== !c.exportOnly).map((c) => [c.key, choosing.show[c.key]]),
                      ),
                      order: choosing.keys.join() === usual.join() ? [] : choosing.keys,
                    };
                    saving.run(
                      () => saveColumnChoice(output.columns!.listKey, next),
                      () => {
                        setChoice(next);
                        setChoosing(null);
                      },
                    );
                  }}
                >
                  {saving.pending ? "Saving..." : "Save"}
                </Button>
              </div>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}

function Chip({ label, what, onRemove }: { label: string; what: string; onRemove: () => void }) {
  return (
    <span className="inline-flex max-w-full items-center gap-1.5 rounded-md bg-nq-accbg py-1 pl-2.5 pr-1.5 text-[12.5px] text-nq-acc">
      <span className="truncate">
        {label}: <span className="font-medium">{what}</span>
      </span>
      <button type="button" onClick={onRemove} aria-label={`Remove the filter ${label}`} className="opacity-75 hover:opacity-100">
        <X className="size-3.5" strokeWidth={2} />
      </button>
    </span>
  );
}

/** The window of a column: sort, a box to type part of a value, and the values in the list with how many rows each. */
function FilterWindow({
  column,
  at,
  state,
  rows,
  passes,
  onClose,
  onSort,
  onText,
  onToggle,
  onClear,
}: {
  column: ListColumn;
  at: { x: number; y: number };
  state: State;
  rows: ListRow[];
  passes: (row: ListRow, skip?: string) => boolean;
  onClose: () => void;
  onSort: (dir: 1 | -1) => void;
  onText: (text: string) => void;
  onToggle: (label: string) => void;
  onClear: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const text = state.text[column.key] ?? "";
  const picked = state.picked[column.key] ?? [];
  const sorted = state.sort?.key === column.key ? state.sort.dir : 0;

  // Closes with a click outside, Escape, scrolling or resizing (it is placed under its header).
  useEffect(() => {
    const down = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) onClose();
    };
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const away = (e: Event) => {
      if (!(e.target instanceof Node && box.current?.contains(e.target))) onClose();
    };
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", key);
    window.addEventListener("scroll", away, true);
    window.addEventListener("resize", onClose);
    return () => {
      document.removeEventListener("mousedown", down);
      document.removeEventListener("keydown", key);
      window.removeEventListener("scroll", away, true);
      window.removeEventListener("resize", onClose);
    };
  }, [onClose]);

  // Every value in the list; the number is how many rows have it with the other filters on.
  const counts = new Map<string, number>();
  const order = new Map<string, string | number>();
  for (const r of rows) {
    for (const l of labelsOf(column, r.cells[column.key])) {
      if (!counts.has(l)) counts.set(l, 0);
      if (!order.has(l)) order.set(l, column.type === "date" ? String(r.cells[column.key]?.value ?? "").slice(0, 7) : l);
    }
  }
  for (const r of rows) if (passes(r, column.key)) for (const l of labelsOf(column, r.cells[column.key])) counts.set(l, (counts.get(l) ?? 0) + 1);
  const t = text.trim().toLowerCase();
  const values = [...counts]
    .filter(([l]) => !t || l.toLowerCase().includes(t))
    .sort(([a], [b]) => {
      if (a === EMPTY || b === EMPTY) return a === b ? 0 : a === EMPTY ? 1 : -1;
      if (column.type === "date") return String(order.get(b)).localeCompare(String(order.get(a))); // newest month first
      if (column.type === "number") return Number(a) - Number(b);
      return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
    });

  const [up, down] = column.type === "date" ? ["Oldest first", "Newest first"] : column.type === "number" ? ["1 → 9", "9 → 1"] : ["A → Z", "Z → A"];
  const left = typeof window === "undefined" ? at.x : Math.max(8, Math.min(at.x, window.innerWidth - 268));
  const sortClass = (on: boolean) =>
    cn("flex-1 rounded-md border py-1 text-xs", on ? "border-nq-ink bg-nq-ink text-white" : "border-nq-line2 text-nq-ink2 hover:bg-nq-page");

  return (
    <div
      ref={box}
      style={{ left, top: at.y }}
      className="fixed z-50 w-[260px] rounded-xl border border-nq-line2 bg-white p-2 text-[13px] text-nq-ink shadow-[0_10px_30px_rgba(0,0,0,0.12)]"
    >
      <div className="mb-2 flex gap-1 border-b border-nq-line pb-2">
        <button type="button" className={sortClass(sorted === 1)} onClick={() => onSort(1)}>
          {up}
        </button>
        <button type="button" className={sortClass(sorted === -1)} onClick={() => onSort(-1)}>
          {down}
        </button>
      </div>
      <div className="relative mb-1.5">
        <Search className="absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-nq-ink3" strokeWidth={2} />
        <input
          autoFocus
          value={text}
          onChange={(e) => onText(e.target.value)}
          placeholder={`Type part of ${column.label.toLowerCase()}`}
          aria-label={`Filter ${column.label} by text`}
          className="h-8 w-full rounded-md border border-nq-line2 pl-7 pr-2 text-[12.5px] outline-none focus:border-nq-acc"
        />
      </div>
      <div className="max-h-60 overflow-y-auto">
        {values.length === 0 ? (
          <p className="px-1.5 py-2 text-xs text-nq-ink3">No value contains that.</p>
        ) : (
          values.map(([label, n]) => (
            <label key={label} className="flex cursor-pointer items-center gap-2 rounded-md px-1.5 py-1.5 hover:bg-nq-page">
              <input
                type="checkbox"
                checked={picked.includes(label)}
                onChange={() => onToggle(label)}
                className="size-[15px] accent-nq-acc"
              />
              <span className="min-w-0 flex-1 truncate">{label}</span>
              <span className="text-xs text-nq-ink3">{n}</span>
            </label>
          ))
        )}
      </div>
      <div className="mt-1.5 flex justify-between border-t border-nq-line px-1.5 pt-2 text-xs">
        <button type="button" onClick={onClear} className="text-nq-ink3 hover:text-nq-ink">
          Clear
        </button>
        <button type="button" onClick={onClose} className="text-nq-acc hover:underline">
          Done
        </button>
      </div>
    </div>
  );
}
