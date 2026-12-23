"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { Pill, Panel } from "@/components/app-shell/page-parts";
import { SegmentedLinks } from "@/components/app-shell/segmented-links";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
import { LibraryCards } from "@/components/risk/library-cards";
import { NewAssessment, type NewPreset } from "@/components/risk/new-assessment";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RA_WORDS, TONE_ORDER, type RaTone } from "@/lib/risk/model";
import type { TypeKey } from "@/lib/risk/types";
import { cn } from "@/lib/utils";

// The list of risk assessments (docs/base-risk-assessments.md; Irene, 23/12/2026): the educator's are cards, excursions
// first and then her home, sorted action needed, renewal soon, in progress, all good; the colour buttons are the legend
// and they filter. Who coordinates has the common list (docs/base-listas.md). The library is the second view.

export type RaCard = {
  id: string;
  title: string;
  typeKey: TypeKey;
  typeName: string;
  group: "home" | "excursion";
  subtitle: string;
  educatorId: string;
  educatorName: string;
  tone: RaTone;
  word: string;
  note: string;
  validUntil: string;
  validSort: string | null;
  signatures: string;
  personalised: number | null;
  action: "Sign" | "Continue" | "Renew" | "View";
  archived: boolean;
};

const HREF = "/safety/risk-assessments";
const PILL: Record<RaTone, "bad" | "warn" | "accent" | "ok" | "neutral"> = { bad: "bad", warn: "warn", acc: "accent", ok: "ok", grey: "neutral" };
const EDGE: Record<RaTone, string> = { bad: "border-t-nq-bad", warn: "border-t-nq-warn", acc: "border-t-nq-acc", ok: "border-t-nq-ok", grey: "border-t-nq-line2" };
const DOT: Record<RaTone, string> = { bad: "bg-nq-bad", warn: "bg-nq-warn", acc: "bg-nq-acc", ok: "bg-nq-ok", grey: "bg-nq-line2" };
const LEGEND: RaTone[] = ["bad", "warn", "acc", "ok"];

export function RiskBoard({
  cards,
  view,
  tab,
  archived,
  people,
}: {
  cards: RaCard[];
  view: "cards" | "list";
  tab: "mine" | "library";
  archived: boolean;
  people: { value: string; label: string }[];
}) {
  const router = useRouter();
  const [preset, setPreset] = useState<NewPreset | null>(null);
  const [q, setQ] = useState("");
  const [only, setOnly] = useState<RaTone | null>(null);

  // The home types each educator already has (one of each at a time).
  const have: Record<string, TypeKey[]> = {};
  const homeIds: Record<string, string> = {};
  for (const c of cards) {
    if (c.group !== "home" || c.archived) continue;
    (have[c.educatorId] ??= []).push(c.typeKey);
    homeIds[`${c.educatorId}:${c.typeKey}`] = c.id;
  }

  const tabs = (
    <SegmentedLinks
      options={[
        { href: HREF, label: view === "cards" ? "My risk assessments" : "Assessments", on: tab === "mine" },
        { href: `${HREF}?tab=library`, label: "Library", on: tab === "library" },
      ]}
    />
  );
  const archivedCount = cards.filter((c) => c.archived).length;
  const views = (
    <SegmentedLinks
      options={[
        { href: HREF, label: "Active", on: !archived },
        { href: `${HREF}?view=archived`, label: "Archived", count: archivedCount, on: archived },
      ]}
    />
  );
  const newButton = people.length > 0 && (
    <Button type="button" size="sm" onClick={() => setPreset({})}>
      <Plus className="size-4" strokeWidth={1.75} /> New risk assessment
    </Button>
  );
  const window_ = <NewAssessment preset={preset} onClose={() => setPreset(null)} people={people} have={have} />;

  if (tab === "library") {
    return (
      <>
        <LibraryCards
          tabs={tabs}
          canStart={people.length > 0}
          onStart={(p) => setPreset(p)}
          existing={people.length === 1 ? Object.fromEntries((have[people[0].value] ?? []).map((t) => [t, `${HREF}/${homeIds[`${people[0].value}:${t}`]}`])) : {}}
        />
        {window_}
      </>
    );
  }

  const inView = cards.filter((c) => c.archived === archived);

  if (view === "list") {
    const columns: ListColumn[] = [
      { key: "title", label: "Assessment" },
      { key: "type", label: "Type" },
      { key: "educator", label: "Educator" },
      { key: "state", label: "State" },
      { key: "note", label: "What happens" },
      { key: "valid", label: "Valid until", type: "date" },
      { key: "signatures", label: "Signatures" },
      { key: "personalised", label: "Personalised", type: "number", align: "right" },
    ];
    const rows: ListRow[] = [...inView]
      .sort((a, b) => TONE_ORDER[a.tone] - TONE_ORDER[b.tone] || a.title.localeCompare(b.title))
      .map((c) => ({
        id: c.id,
        onClick: () => router.push(`${HREF}/${c.id}`),
        cells: {
          title: { value: c.title, show: <span className="font-medium">{c.title}</span> },
          type: { value: c.typeName },
          educator: { value: c.educatorName },
          state: { value: c.word, show: <Pill tone={PILL[c.tone]}>{c.word}</Pill> },
          note: { value: c.note },
          valid: { value: c.validSort, show: c.validUntil, text: c.validUntil, also: c.validUntil },
          signatures: { value: c.signatures },
          personalised: { value: c.personalised, show: c.personalised === null ? "" : `${c.personalised}%`, text: c.personalised === null ? "" : `${c.personalised}%` },
        },
      }));
    return (
      <>
        <div className="mb-3">{tabs}</div>
        <DataList
          id={archived ? "risk-archived" : "risk"}
          noun={["assessment", "assessments"]}
          empty={archived ? "Nothing archived." : "No risk assessments yet."}
          columns={columns}
          rows={rows}
          actions={
            <>
              {views}
              {newButton}
            </>
          }
        />
        {window_}
      </>
    );
  }

  const found = inView.filter((c) => !q.trim() || `${c.title} ${c.typeName} ${c.subtitle}`.toLowerCase().includes(q.trim().toLowerCase()));
  const shown = found.filter((c) => !only || c.tone === only).sort((a, b) => TONE_ORDER[a.tone] - TONE_ORDER[b.tone] || a.title.localeCompare(b.title));
  const chip = (on: boolean) => cn("inline-flex h-8 items-center gap-2 rounded-full border px-3 text-[13px]", on ? "border-nq-ink bg-nq-ink text-white" : "border-nq-line2 bg-white text-nq-ink2 hover:bg-nq-hover");

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-2.5">
        {tabs}
        <div className="relative w-72">
          <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-nq-ink3" strokeWidth={1.75} />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" aria-label="Search" className="bg-white pl-8" />
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2 [&>button]:h-9">
          {views}
          {newButton}
        </div>
      </div>
      {!archived && (
        <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="What each colour means">
          <button type="button" aria-pressed={only === null} onClick={() => setOnly(null)} className={chip(only === null)}>
            All ({found.length})
          </button>
          {LEGEND.map((tone) => (
            <button key={tone} type="button" aria-pressed={only === tone} onClick={() => setOnly(only === tone ? null : tone)} className={chip(only === tone)}>
              <span className={cn("size-2.5 rounded-full", DOT[tone])} />
              {RA_WORDS[tone]} ({found.filter((c) => c.tone === tone).length})
            </button>
          ))}
        </div>
      )}
      {shown.length === 0 && (
        <Panel>
          <p className="text-[13px] text-nq-ink2">{archived ? "Nothing archived." : cards.length === 0 ? "No risk assessments yet. Start one with New risk assessment, or from the Library." : "Nothing matches."}</p>
        </Panel>
      )}
      {(["excursion", "home"] as const).map((group) => {
        const list = shown.filter((c) => c.group === group);
        if (!list.length) return null;
        return (
          <section key={group} className="mb-6">
            <h2 className="mb-2 text-[13px] font-medium text-nq-ink2">
              {group === "excursion" ? "Excursions" : "Your home"} ({list.length})
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
              {list.map((c) => (
                <article key={c.id} className={cn("flex flex-col rounded-[14px] border border-t-[3px] border-nq-line bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(16,24,40,0.05)]", EDGE[c.tone])}>
                  <h3 className="font-medium">{c.title}</h3>
                  <p className="text-[13px] text-nq-ink3">{c.subtitle}</p>
                  <p className="mt-2">
                    <Pill tone={PILL[c.tone]}>{c.word}</Pill>
                  </p>
                  {c.note && <p className={cn("mt-1.5 text-[13px]", c.tone === "bad" ? "font-medium text-nq-bad" : "text-nq-ink2")}>{c.note}</p>}
                  <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[13px]">
                    <dt className="text-nq-ink3">Valid until</dt>
                    <dd>{c.validUntil}</dd>
                    <dt className="text-nq-ink3">Signatures</dt>
                    <dd>{c.signatures}</dd>
                  </dl>
                  <div className="mt-auto flex items-center gap-3 pt-3">
                    <div className="min-w-0 flex-1">
                      {c.personalised !== null && (
                        <>
                          <div className="h-1.5 overflow-hidden rounded-full bg-nq-line">
                            <div className="h-full rounded-full bg-nq-ink2" style={{ width: `${c.personalised}%` }} />
                          </div>
                          <p className="mt-1 text-xs text-nq-ink3">{c.personalised}% personalised</p>
                        </>
                      )}
                    </div>
                    <Button asChild size="sm" variant={c.action === "View" ? "outline" : "default"}>
                      <Link href={`${HREF}/${c.id}`}>{c.action}</Link>
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        );
      })}
      {window_}
    </>
  );
}
