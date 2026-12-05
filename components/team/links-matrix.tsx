"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Pill } from "@/components/app-shell/page-parts";
import { FormError, selectClass } from "@/components/app-shell/form-parts";
import { cn } from "@/lib/utils";
import type { ActionResult } from "@/lib/action-result";
import { addLinks, removeLinks } from "@/lib/team/actions";
import { KIND_LABEL, type PersonOption } from "@/lib/team/types";

export type MatrixKind = "coordinator" | "assistant";
export type MatrixEducator = { id: string; name: string; suburb: string };

/**
 * The tabs. Rows are the people covered (educators; and assistants, for their coordinators: Irene, 05/12/2026, "una
 * coordinadora también debe tener asignados asistentes"), columns who works with them.
 */
type Tab = "coordinator" | "assistant" | "assistant_coordinator";
const TABS: { id: Tab; kind: MatrixKind; rows: "educators" | "assistants"; label: string }[] = [
  { id: "coordinator", kind: "coordinator", rows: "educators", label: "Coordinators" },
  { id: "assistant", kind: "assistant", rows: "educators", label: "Assistants" },
  { id: "assistant_coordinator", kind: "coordinator", rows: "assistants", label: "Coordinators of assistants" },
];
const key = (kind: MatrixKind, memberId: string, educatorId: string) => `${kind}|${memberId}|${educatorId}`;

/**
 * "Who works with whom": one row per educator, one column per coordinator (or assistant). A box ticked = they work
 * together; it saves at once. "All shown" / "None" on a column, and "All" / "None" on a row, change many at once
 * (Irene, 05/12/2026: "igual que puedo poner All shown, que haya una para quitarlo todo, y en las filas también").
 * Search and filters keep 100 educators usable. A relief has dates: it is set from the file of the educator.
 */
export function LinksMatrix({
  educators: educatorRows,
  assistants,
  people,
  initial,
}: {
  educators: MatrixEducator[];
  /** The assistants, as rows of the tab "Coordinators of assistants". */
  assistants: MatrixEducator[];
  people: Record<MatrixKind, PersonOption[]>;
  /** The links there are: `${kind}|${memberId}|${educatorId}`. */
  initial: string[];
}) {
  const [links, setLinks] = useState(() => new Set(initial));
  const [tab, setTab] = useState<Tab>("coordinator");
  const { kind, rows: rowsOf } = TABS.find((t) => t.id === tab) ?? TABS[0];
  const educators = rowsOf === "assistants" ? assistants : educatorRows;
  const rowNoun = rowsOf === "assistants" ? "assistant" : "educator";
  const [query, setQuery] = useState("");
  const [onlyNone, setOnlyNone] = useState(false);
  const [of, setOf] = useState("");
  const [message, setMessage] = useState<{ text: string; undo: (() => void) | null } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const columns = people[kind];
  const has = (memberId: string, educatorId: string) => links.has(key(kind, memberId, educatorId));
  const countOf = (educatorId: string) => columns.filter((p) => has(p.value, educatorId)).length;
  const q = query.trim().toLowerCase();
  const shown = educators.filter(
    (e) =>
      (!q || e.name.toLowerCase().includes(q) || e.suburb.toLowerCase().includes(q)) &&
      (!onlyNone || countOf(e.id) === 0) &&
      (!of || has(of, e.id)),
  );
  const withoutAny = educators.filter((e) => countOf(e.id) === 0).length;

  /**
   * Adds or takes away the pairs (member x educator) that are not yet as wanted: on the screen at once, then in the
   * database. If the database says no, the screen goes back. `undo` does the opposite.
   */
  function change(on: boolean, memberIds: string[], educatorIds: string[], done: (n: number) => string, isUndo = false) {
    const pairs = memberIds.flatMap((m) =>
      educatorIds.filter((e) => e !== m && has(m, e) !== on).map((e) => ({ m, e })),
    );
    if (pairs.length === 0) {
      setMessage({ text: on ? "They already work together." : "Nothing to remove.", undo: null });
      return;
    }
    const k = kind;
    const keys = pairs.map((p) => key(k, p.m, p.e));
    const apply = (add: boolean) =>
      setLinks((prev) => {
        const next = new Set(prev);
        for (const x of keys) {
          if (add) next.add(x);
          else next.delete(x);
        }
        return next;
      });
    apply(on);
    setError(null);
    const members = [...new Set(pairs.map((p) => p.m))];
    const educatorsOfPairs = [...new Set(pairs.map((p) => p.e))];
    startTransition(async () => {
      // A row or a column: one side has a single person, so the cross product is exactly the pairs changed.
      const run = (add: boolean): Promise<ActionResult> =>
        add
          ? addLinks({ kind: k, memberIds: members, educatorIds: educatorsOfPairs })
          : removeLinks({ kind: k, memberIds: members, educatorIds: educatorsOfPairs });
      const result = await run(on);
      if (result.error !== undefined) {
        apply(!on);
        setError(result.error);
        setMessage(null);
        return;
      }
      setMessage({
        text: `${done(pairs.length)} Saved.`,
        undo: isUndo
          ? null
          : () => {
              setMessage(null);
              apply(!on);
              startTransition(async () => {
                const back = await run(!on);
                if (back.error !== undefined) {
                  apply(on);
                  setError(back.error);
                }
              });
            },
      });
    });
  }

  const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
  const linkBtn = "text-[11px] font-normal text-nq-acc hover:underline disabled:opacity-50";

  return (
    <>
      <div className="mb-4 flex gap-0.5 border-b border-nq-line">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setTab(t.id);
              setOf("");
              setMessage(null);
            }}
            className={cn(
              "-mb-px border-b-2 px-3.5 py-2 text-sm",
              t.id === tab ? "border-nq-ink font-medium text-nq-ink" : "border-transparent text-nq-ink2 hover:text-nq-ink",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mb-3.5 flex flex-wrap items-center gap-2.5">
        <div className="relative w-64">
          <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-nq-ink3" strokeWidth={1.75} />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={rowsOf === "assistants" ? "Search assistant" : "Search educator or suburb"}
            aria-label={rowsOf === "assistants" ? "Search assistant" : "Search educator or suburb"}
            className="bg-white pl-8"
          />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={onlyNone}
            onChange={(e) => setOnlyNone(e.target.checked)}
            className="size-4 accent-nq-acc"
          />
          Without {kind === "coordinator" ? "a coordinator" : "an assistant"} ({withoutAny})
        </label>
        <select value={of} onChange={(e) => setOf(e.target.value)} className={`${selectClass} w-auto`} aria-label="Of">
          <option value="">Of any {KIND_LABEL[kind].one.toLowerCase()}</option>
          {columns.map((p) => (
            <option key={p.value} value={p.value}>
              Of {p.label}
            </option>
          ))}
        </select>
        <span className="ml-auto text-[13px] text-nq-ink3">
          {shown.length} of {educators.length} {rowNoun}s
        </span>
      </div>

      <div className="mb-3 empty:hidden">
        <FormError message={error} />
        {message && (
          <p className="flex items-center gap-3 rounded-lg bg-nq-okbg px-3 py-2 text-sm text-nq-ok" role="status">
            <span className="flex-1">{message.text}</span>
            {message.undo && (
              <button type="button" onClick={message.undo} className="font-medium underline">
                Undo
              </button>
            )}
          </p>
        )}
      </div>

      {columns.length === 0 ? (
        <p className="rounded-[14px] border border-nq-line bg-white px-5 py-4 text-sm text-nq-ink3">
          Nobody in the team has the role {KIND_LABEL[kind].one}.
        </p>
      ) : (
        <div className="max-h-[calc(100vh-280px)] overflow-auto rounded-[14px] border border-nq-line bg-white">
          <table className="w-max min-w-full border-separate border-spacing-0 text-[13px]">
            <thead>
              <tr>
                <th className="sticky left-0 top-0 z-30 w-80 min-w-80 border-b border-r border-nq-line bg-nq-page px-4 py-2.5 text-left font-medium text-nq-ink2">
                  {rowsOf === "assistants" ? "Assistant" : "Educator"}
                </th>
                {columns.map((p) => {
                  const n = educators.filter((e) => has(p.value, e.id)).length;
                  const ids = shown.map((e) => e.id);
                  return (
                    <th
                      key={p.value}
                      className="sticky top-0 z-20 w-28 min-w-28 border-b border-nq-line bg-nq-page px-1.5 pb-2 pt-2.5 text-center align-bottom font-medium"
                    >
                      <span className="block truncate text-[12.5px] text-nq-ink" title={p.label}>
                        {p.label}
                      </span>
                      <span className="mb-1.5 mt-0.5 block text-[11px] font-normal text-nq-ink3">{plural(n, rowNoun)}</span>
                      <button
                        type="button"
                        disabled={pending}
                        className={linkBtn}
                        onClick={() =>
                          change(true, [p.value], ids, (c) => `${p.label} now works with ${plural(c, `more ${rowNoun}`)}.`)
                        }
                      >
                        All shown
                      </button>
                      <span className="mx-1 text-[11px] text-nq-line">·</span>
                      <button
                        type="button"
                        disabled={pending}
                        className={linkBtn}
                        onClick={() =>
                          change(false, [p.value], ids, (c) => `${p.label} no longer works with ${plural(c, rowNoun)}.`)
                        }
                      >
                        None
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {shown.length === 0 && (
                <tr>
                  <td colSpan={columns.length + 1} className="px-4 py-4 text-nq-ink3">
                    No {rowNoun}s match.
                  </td>
                </tr>
              )}
              {shown.map((e) => {
                const n = countOf(e.id);
                const ids = columns.map((p) => p.value);
                return (
                  <tr key={e.id} className="group">
                    <td className="sticky left-0 z-10 border-b border-r border-nq-line bg-white px-4 py-2 group-hover:bg-nq-page">
                      <div className="flex items-center gap-2.5">
                        <span className="min-w-0 flex-1">
                          <Link href={`/master-data/the-team/${e.id}`} className="block truncate hover:underline">
                            {e.name}
                          </Link>
                          {e.suburb && <span className="block text-xs text-nq-ink3">{e.suburb}</span>}
                        </span>
                        {n === 0 ? <Pill tone="warn">None</Pill> : <span className="text-xs text-nq-ink3">{n}</span>}
                        <span className="whitespace-nowrap">
                          <button
                            type="button"
                            disabled={pending}
                            className={linkBtn}
                            onClick={() =>
                              change(true, ids, [e.id], (c) => `${e.name}: ${plural(c, KIND_LABEL[kind].one.toLowerCase())} added.`)
                            }
                          >
                            All
                          </button>
                          <span className="mx-1 text-[11px] text-nq-line">·</span>
                          <button
                            type="button"
                            disabled={pending}
                            className={linkBtn}
                            onClick={() =>
                              change(false, ids, [e.id], (c) => `${e.name}: ${plural(c, KIND_LABEL[kind].one.toLowerCase())} removed.`)
                            }
                          >
                            None
                          </button>
                        </span>
                      </div>
                    </td>
                    {columns.map((p) => {
                      const on = has(p.value, e.id);
                      return (
                        <td key={p.value} className="border-b border-nq-line p-0 text-center group-hover:bg-nq-page">
                          <label className="flex h-11 cursor-pointer items-center justify-center hover:bg-nq-accbg">
                            <input
                              type="checkbox"
                              checked={on}
                              disabled={pending || p.value === e.id}
                              aria-label={`${p.label} works with ${e.name}`}
                              onChange={() =>
                                change(!on, [p.value], [e.id], () =>
                                  on ? `${p.label} no longer works with ${e.name}.` : `${p.label} now works with ${e.name}.`,
                                )
                              }
                              className="size-4 cursor-pointer accent-nq-acc"
                            />
                          </label>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

