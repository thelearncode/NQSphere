"use client";

import { useMemo, useState } from "react";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/app-shell/modal";
import { Panel, Pill, SectionLabel } from "@/components/app-shell/page-parts";
import { FormError, Notice, selectClass } from "@/components/app-shell/form-parts";
import { DataList, type ListRow } from "@/components/list/data-list";
import { PolicyDates, PolicyText } from "@/components/policies/policy-text";
import { readWordFile, type WordFile } from "@/lib/policies/docx";
import { findStructure, importManual, type Choices, type FoundPolicy } from "@/lib/policies/import";
import { loadPolicies, saveSectionsForLoad, type LoadItem } from "@/lib/policies/actions";
import { addYear, CHANGE_MAX, labelOf, SECTION_MAX, SECTIONS_MAX, type Part, type Section } from "@/lib/policies/types";

// The load of the Word of a service (docs/base-policies.md, "Carga inicial"). The Word comes first and the skeleton comes
// out of it (Irene, 08/12/2026): what was found is ticked and renamed here. The file is read in the browser: nothing is
// sent until "Load".

const BATCH = 8;
/** Bytes of one group of policies: a server action takes at most 1 MB. */
const BATCH_SIZE = 600_000;

type Dates = Record<string, { effective?: string; review?: string }>;
/** What who loads changed of a title that was found. */
type Edit = { on?: boolean; name?: string; into?: string };

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Splits the Word again only when what it is split with changes (not on every letter of a new name). */
function useSplit(word: WordFile | undefined, level: number, splitWith: string) {
  return useMemo(() => {
    if (!word) return null;
    const s = JSON.parse(splitWith) as { sections: { id: string; title: string }[]; choices: Choices; pages: string[] };
    return importManual(word, s.sections, s.pages, s.choices, level);
  }, [word, level, splitWith]);
}

export function WordLoad({
  serviceId,
  sections: saved,
  openings: savedOpenings,
  existing,
  today,
}: {
  serviceId: string;
  /** The skeleton the service already has, if any. */
  sections: Section[];
  openings: string[];
  /** Numbers and titles (lower case) of the policies the service already has. */
  existing: string[];
  today: string;
}) {
  const [file, setFile] = useState<{ name: string; word: WordFile } | null>(null);
  const [level, setLevel] = useState<number | null>(null);
  const [edits, setEdits] = useState<Record<string, Edit>>({});
  const [noPage, setNoPage] = useState<Set<string>>(new Set());
  const [skipped, setSkipped] = useState<Set<string>>(new Set());
  const [dates, setDates] = useState<Dates>({});
  const [preview, setPreview] = useState<{ title: string; parts: Part[]; dates?: React.ComponentProps<typeof PolicyDates> } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const structure = useMemo(() => (file ? findStructure(file.word, level ?? undefined) : null), [file, level]);

  /** The titles found, with what the service already has and what was changed on this screen. */
  const titles = (structure?.sections ?? []).map((f) => {
    const there = saved.find((s) => same(s.title, f.title));
    const edit = edits[f.key] ?? {};
    return { ...f, there, on: edit.on ?? (there ? true : f.suggested), name: edit.name ?? there?.title ?? f.title, into: edit.into ?? "" };
  });
  const ticked = titles.filter((t) => t.on);
  /** Without any section title, all the text goes into one section. */
  const chosen = ticked.length ? ticked : [{ key: "policy", title: "Policy", name: "Policy", there: saved.find((s) => same(s.title, "Policy")) }];
  const pages = structure ? [...structure.openings] : [];
  const wantedPages = pages.filter((p) => !noPage.has(p));

  // The file is split with the titles as they are in the Word; the names written here are put on afterwards.
  const splitWith = JSON.stringify({
    sections: chosen.map((c) => ({ id: c.key, title: c.title })),
    choices: Object.fromEntries(titles.filter((t) => !t.on && t.into).map((t) => [t.key, t.into])),
    pages: [...wantedPages, ...savedOpenings.filter((o) => !pages.some((p) => same(p, o)))],
  });
  const result = useSplit(file?.word, structure?.policyLevel ?? 1, splitWith);

  const nameOf = new Map(chosen.map((c) => [c.key, c.name]));
  const named = (parts: Part[]) => parts.map((p) => ({ ...p, t: nameOf.get(p.s ?? "") ?? p.t }));
  const there = new Set(existing);
  const isThere = (p: FoundPolicy) => there.has((p.number || p.title).toLowerCase());
  const found = result?.policies ?? [];
  const wanted = found.filter((p) => !skipped.has(p.key) && !isThere(p));
  const effectiveOf = (p: FoundPolicy) => dates[p.key]?.effective ?? p.effective ?? today;
  const reviewOf = (p: FoundPolicy) => dates[p.key]?.review ?? p.review ?? addYear(today);
  const written = (date: string) => date.split("-").reverse().join("/");
  const change = (key: string, edit: Edit) => setEdits((all) => ({ ...all, [key]: { ...all[key], ...edit } }));

  async function choose(picked: File | undefined) {
    if (!picked) return;
    setError(null);
    setNotice(null);
    setBusy("Reading the Word...");
    try {
      const read = await readWordFile(new Uint8Array(await picked.arrayBuffer()));
      setFile({ name: picked.name, word: read });
      setLevel(null);
      setEdits({});
      setNoPage(new Set());
      setSkipped(new Set());
      setDates({});
    } catch {
      setError("This file can't be read. It has to be a Word document (.docx).");
    }
    setBusy(null);
  }

  async function load() {
    if (!result) return;
    setError(null);
    setNotice(null);
    // The skeleton: what was ticked, in the order of the Word, and what the service had that the Word does not.
    const skeleton = [
      ...chosen.map((c) => ({ id: c.there?.id ?? null, title: c.name.trim() })),
      ...saved.filter((s) => !chosen.some((c) => c.there?.id === s.id)).map((s) => ({ id: s.id, title: s.title })),
    ];
    if (skeleton.length > SECTIONS_MAX) return setError(`At most ${SECTIONS_MAX} sections: untick some.`);
    setBusy("Saving the sections...");
    const sections = await saveSectionsForLoad(serviceId, skeleton);
    if ("error" in sections) {
      setError(sections.error);
      return setBusy(null);
    }
    const real = (p: Part): Part => {
      const section = sections.find((s) => same(s.title, nameOf.get(p.s ?? "") ?? p.t));
      return section ? { s: section.id, t: section.title, d: p.d } : p;
    };

    const items: LoadItem[] = [
      ...result.openings
        .filter((o) => !noPage.has(o.title))
        .map((o) => ({
          kind: "opening" as const,
          number: "",
          title: o.title,
          parts: [{ s: null, t: "", d: o.doc }],
          effective: today,
          review: null,
          amendments: "",
        })),
      ...wanted.map((p) => ({
        kind: "policy" as const,
        number: p.number,
        title: p.title,
        parts: p.parts.map(real),
        effective: effectiveOf(p),
        review: reviewOf(p),
        amendments: p.amendments,
      })),
    ];
    let loaded = 0;
    const already: string[] = [];
    let batch: LoadItem[] = [];
    let size = 0;
    const send = async () => {
      if (!batch.length) return true;
      setBusy(`Loading... ${loaded + already.length} of ${items.length}`);
      const answer = await loadPolicies(serviceId, batch);
      if ("error" in answer) {
        setError(`${answer.error} ${loaded} were loaded before this.`);
        return false;
      }
      loaded += answer.loaded;
      already.push(...answer.skipped);
      batch = [];
      size = 0;
      return true;
    };
    for (const item of items) {
      const own = new TextEncoder().encode(JSON.stringify(item)).length;
      if (batch.length && (batch.length >= BATCH || size + own > BATCH_SIZE) && !(await send())) return setBusy(null);
      batch.push(item);
      size += own;
    }
    if (!(await send())) return setBusy(null);
    setBusy(null);
    setNotice(`${loaded} loaded.${already.length ? ` Already there, not touched: ${already.join(", ")}.` : ""}`);
  }

  const titleRows: ListRow[] = titles.map((t) => ({
    id: t.key,
    cells: {
      name: {
        value: t.name,
        show: t.on ? (
          <Input aria-label="Name of the section" value={t.name} maxLength={SECTION_MAX} onChange={(e) => change(t.key, { name: e.target.value })} />
        ) : (
          <span className="text-nq-ink2">{t.name}</span>
        ),
      },
      count: { value: t.count, show: `${t.count} of ${structure!.policies}` },
      otherwise: {
        value: t.on ? "Section" : t.into ? `Inside ${nameOf.get(t.into) ?? ""}` : "Subheading",
        show: t.on ? (
          <Pill tone="ok">Section</Pill>
        ) : (
          <select
            aria-label={`What to do with ${t.name}`}
            className={`${selectClass} w-auto`}
            value={nameOf.has(t.into) ? t.into : ""}
            onChange={(e) => change(t.key, { into: e.target.value })}
          >
            <option value="">Keep it as a subheading where it is</option>
            {ticked.map((s) => (
              <option key={s.key} value={s.key}>
                Put its text inside “{s.name}”
              </option>
            ))}
          </select>
        ),
      },
    },
  }));

  const pageRows: ListRow[] = pages.map((title) => {
    const page = result?.openings.find((o) => o.title === title);
    return {
      id: title,
      onClick: page ? () => setPreview({ title, parts: [{ s: null, t: "", d: page.doc }] }) : undefined,
      cells: { name: { value: title, show: <span className="font-medium">{title}</span> } },
    };
  });

  const rows: ListRow[] = found.map((p) => {
    const already = isThere(p);
    const check = already
      ? "Already there"
      : !p.parts.length
        ? "No text found"
        : !p.review
          ? "No review date in the Word"
          : p.amendments.length > CHANGE_MAX
            ? "Amendments too long: they are cut"
            : "Ready";
    const dateCell = (field: "effective" | "review", value: string) => ({
      value,
      show: (
        <input
          type="date"
          aria-label={field === "effective" ? "In force from" : "Next review"}
          className="h-8 rounded-md border border-input bg-white px-2 text-[13px]"
          value={value}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => e.target.value && setDates((d) => ({ ...d, [p.key]: { ...d[p.key], [field]: e.target.value } }))}
        />
      ),
    });
    return {
      id: p.key,
      // As it will look once loaded, with its dates and amendments at the end.
      onClick: () =>
        setPreview({
          title: labelOf(p),
          parts: named(p.parts),
          dates: { effective: written(effectiveOf(p)), review: written(reviewOf(p)), amendments: p.amendments },
        }),
      cells: {
        number: { value: p.number },
        title: { value: p.title, show: <span className="font-medium">{p.title}</span> },
        sections: { value: p.parts.length, show: `${p.parts.length} of ${chosen.length}`, also: named(p.parts).map((x) => x.t).join(" ") },
        effective: dateCell("effective", effectiveOf(p)),
        review: dateCell("review", reviewOf(p)),
        check: { value: check, show: <Pill tone={check === "Ready" ? "ok" : already ? "neutral" : "warn"}>{check}</Pill> },
      },
    };
  });

  const pageCount = result?.openings.filter((o) => !noPage.has(o.title)).length ?? 0;

  return (
    <div>
      <Notice message={notice} onClose={() => setNotice(null)} />
      <Panel className="flex flex-wrap items-center gap-3">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-input bg-white px-3 py-1.5 text-sm font-medium shadow-sm hover:bg-nq-hover">
          <Upload className="size-4" strokeWidth={1.75} />
          {file ? "Choose another Word" : "Choose the Word"}
          <input
            type="file"
            accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            className="sr-only"
            onChange={(e) => {
              void choose(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
        <span className="text-[13px] text-nq-ink3">{busy ?? file?.name ?? "A .docx. Nothing is saved until you press Load."}</span>
        {result && (
          <Button className="ml-auto" size="sm" disabled={!!busy || wanted.length + pageCount === 0} onClick={() => void load()}>
            Load {wanted.length} {wanted.length === 1 ? "policy" : "policies"}
            {pageCount ? ` and ${pageCount} opening page${pageCount === 1 ? "" : "s"}` : ""}
          </Button>
        )}
      </Panel>
      <FormError message={error} />

      {file && structure && result && (
        <>
          <Panel className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px]">
            {structure.labelled && <span className="text-nq-ink2">Each policy starts where the Word says its number (“Policy 1.0”).</span>}
            <label className={structure.labelled ? "hidden" : "flex items-center gap-2"}>
              <span className="whitespace-nowrap text-nq-ink2">A policy starts at</span>
              <select
                className={`${selectClass} w-auto`}
                value={structure.policyLevel}
                onChange={(e) => {
                  setLevel(Number(e.target.value));
                  setSkipped(new Set());
                  setDates({});
                }}
              >
                {structure.levels.map((l) => (
                  <option key={l.level} value={l.level}>
                    Heading {l.level} ({l.count}, e.g. “{l.example.slice(0, 40)}”)
                  </option>
                ))}
              </select>
            </label>
            {!structure.levels.length && (
              <span className="text-nq-bad">The Word has no heading styles: mark the titles with Heading 1, 2, 3 and choose it again.</span>
            )}
            {file.word.pictures > 0 && <span className="text-nq-warn">{file.word.pictures} pictures are not loaded.</span>}
            {file.word.textBoxes > 0 && <span className="text-nq-warn">{file.word.textBoxes} text boxes are not read.</span>}
          </Panel>

          <div className="mt-6 grid items-start gap-6 xl:grid-cols-[2fr_1fr]">
            <div className="min-w-0">
              <SectionLabel label="Sections found in the policies" note={`${ticked.length} ticked`} />
              <Panel className="px-0 py-0">
                <DataList
                  id="policy-load-sections"
                  search={false}
                  noun={["title", "titles"]}
                  empty="No section title found: all the text of each policy goes into “Policy”."
                  columns={[
                    { key: "name", label: "Name" },
                    { key: "count", label: "In policies", type: "number", className: "w-32" },
                    { key: "otherwise", label: "What it is" },
                  ]}
                  rows={titleRows}
                  selection={{
                    selected: new Set(ticked.map((t) => t.key)),
                    onChange: (next) => titles.forEach((t) => next.has(t.key) !== t.on && change(t.key, { on: next.has(t.key) })),
                  }}
                />
              </Panel>
            </div>
            <div className="min-w-0">
              <SectionLabel label="Opening pages found" note={`${pageCount} ticked · press a line to read it`} />
              <Panel className="px-0 py-0">
                <DataList
                  id="policy-load-openings"
                  search={false}
                  noun={["page", "pages"]}
                  empty="No page with text before the first policy."
                  columns={[{ key: "name", label: "Name" }]}
                  rows={pageRows}
                  selection={{
                    selected: new Set(wantedPages),
                    onChange: (next) => setNoPage(new Set(pages.filter((p) => !next.has(p)))),
                  }}
                />
              </Panel>
            </div>
          </div>

          <SectionLabel label="Policies found" note={`${found.length} · press a line to read it`} className="mt-6" />
          <Panel className="px-0 py-0">
            <DataList
              id="policy-load"
              noun={["policy", "policies"]}
              empty="No policy found. Try another heading level above."
              columns={[
                { key: "number", label: "Number", className: "w-24" },
                { key: "title", label: "Title" },
                { key: "sections", label: "Sections", type: "number" },
                { key: "effective", label: "In force from", type: "date" },
                { key: "review", label: "Next review", type: "date" },
                { key: "check", label: "Check" },
              ]}
              rows={rows}
              selection={{
                selected: new Set(wanted.map((p) => p.key)),
                disabled: new Set(found.filter(isThere).map((p) => p.key)),
                onChange: (next) => setSkipped(new Set(found.filter((p) => !next.has(p.key)).map((p) => p.key))),
              }}
            />
          </Panel>

          {result.ignored.length > 0 && (
            <details className="mt-4 text-[13px] text-nq-ink2">
              <summary className="cursor-pointer">
                Not part of any policy or page ({result.ignored.length}): covers, chapter titles. Check nothing is missing.
              </summary>
              <ul className="mt-2 list-disc space-y-0.5 pl-6 text-nq-ink3">
                {result.ignored.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            </details>
          )}
        </>
      )}

      <Modal open={preview !== null} onClose={() => setPreview(null)} title={preview?.title ?? ""} wide>
        <PolicyText parts={preview?.parts ?? []} empty="No text was found for this one." />
        {preview?.dates && <PolicyDates {...preview.dates} />}
      </Modal>
    </div>
  );
}
