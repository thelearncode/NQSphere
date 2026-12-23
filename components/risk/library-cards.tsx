"use client";

import { useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { Modal } from "@/components/app-shell/modal";
import { Panel, Pill } from "@/components/app-shell/page-parts";
import { Segmented } from "@/components/app-shell/segmented";
import type { NewPreset } from "@/components/risk/new-assessment";
import { RiskPill } from "@/components/risk/rating";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BASE_TEMPLATE, LIBRARY, plain, type LibraryTemplate } from "@/lib/risk/library";
import { raType } from "@/lib/risk/types";

// The library (docs/base-risk-assessments.md; Irene, 23/12/2026: "una libreria de risk assessments que se pueden usar
// como base para hacer otro"): the templates of each type and of the real places. Looking at one shows its lines.

type Filter = "all" | "excursion" | "home";

export function LibraryCards({
  tabs,
  canStart,
  onStart,
  existing,
}: {
  tabs: React.ReactNode;
  canStart: boolean;
  onStart: (preset: NewPreset) => void;
  /** The home types the person already has, with where to open them (only when she works for one educator). */
  existing: Record<string, string>;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const [looking, setLooking] = useState<LibraryTemplate | null>(null);

  const groupOf = (t: LibraryTemplate) => raType(t.type)?.group ?? "home";
  const shown = LIBRARY.filter((t) => (filter === "all" || groupOf(t) === filter) && (!q.trim() || `${t.name} ${t.summary}`.toLowerCase().includes(q.trim().toLowerCase()))).sort(
    (a, b) => Number(groupOf(a) !== "excursion") - Number(groupOf(b) !== "excursion"),
  );
  const count = (f: Filter) => LIBRARY.filter((t) => f === "all" || groupOf(t) === f).length;

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-2.5">
        {tabs}
        <div className="relative w-72">
          <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-nq-ink3" strokeWidth={1.75} />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a place or activity" aria-label="Search the library" className="bg-white pl-8" />
        </div>
        <div className="ml-auto">
          <Segmented<Filter>
            options={[
              { key: "all", label: "All", count: count("all") },
              { key: "excursion", label: "Excursions", count: count("excursion") },
              { key: "home", label: "Your home", count: count("home") },
            ]}
            value={filter}
            onChange={setFilter}
          />
        </div>
      </div>
      {shown.length === 0 && (
        <Panel>
          <p className="text-[13px] text-nq-ink2">Nothing matches.</p>
        </Panel>
      )}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {shown.map((t) => {
          const type = raType(t.type);
          const required = t.rows.filter((r) => r.required).length;
          const have = groupOf(t) === "home" ? existing[t.type] : undefined;
          return (
            <article key={t.key} className="flex flex-col rounded-[14px] border border-nq-line bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(16,24,40,0.05)]">
              <h3 className="font-medium">{t.name}</h3>
              <p className="text-[13px] text-nq-ink3">{t.key === BASE_TEMPLATE[t.type] ? "Base" : groupOf(t) === "excursion" ? "Excursion place" : type?.name}</p>
              <p className="mt-2 text-[13px] text-nq-ink2">{t.summary}</p>
              <p className="mt-2 text-xs text-nq-ink3">
                {t.rows.length} lines · {required} required · {t.regs}
              </p>
              <div className="mt-auto flex flex-wrap justify-end gap-2 pt-3">
                <Button type="button" size="sm" variant="outline" onClick={() => setLooking(t)}>
                  See the lines
                </Button>
                {have ? (
                  <Button asChild size="sm" variant="outline">
                    <Link href={have}>You have it: open</Link>
                  </Button>
                ) : (
                  canStart && (
                    <Button type="button" size="sm" onClick={() => onStart({ typeKey: t.type, start: t.key === BASE_TEMPLATE[t.type] ? "blank" : t.key })}>
                      Make it yours
                    </Button>
                  )
                )}
              </div>
            </article>
          );
        })}
      </div>
      <Modal open={looking !== null} onClose={() => setLooking(null)} title={looking?.name ?? ""} wide>
        {looking && (
          <ul className="max-h-[70vh] space-y-3 overflow-y-auto pr-1">
            {looking.rows.map((r) => {
              const [before, after] = r.rating.split(">");
              return (
                <li key={r.area + r.hazard} className="rounded-lg border border-nq-line px-3.5 py-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium">{r.area}</p>
                    {r.required && <Pill>Required</Pill>}
                    <span className="ml-auto flex items-center gap-1.5 text-xs text-nq-ink3">
                      <RiskPill rating={before} /> to <RiskPill rating={after} />
                    </span>
                  </div>
                  <p className="text-[13px] text-nq-ink2">{r.hazard}</p>
                  <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-[13px]">
                    {[...r.controls, ...(r.here ?? [])].map((c) => (
                      <li key={c}>{plain(c)}</li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ul>
        )}
      </Modal>
    </>
  );
}
