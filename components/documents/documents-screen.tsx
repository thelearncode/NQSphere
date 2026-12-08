"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DataList, type ListRow } from "@/components/list/data-list";
import { AlertCircle, CheckCircle2, CircleDashed, Clock, Hourglass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/app-shell/page-parts";
import { Notice } from "@/components/app-shell/form-parts";
import { cn } from "@/lib/utils";
import { formatDate, formatDateTime } from "@/lib/date-format";
import { isCorrection, type Area, type DocumentType, type TeamDocument } from "@/lib/documents/types";
import type { Cell, DocRule } from "@/lib/documents/view";
import { UploadWindow, type Dates } from "@/components/documents/upload-window";
import { DocumentWindow, type ViewItem } from "@/components/documents/document-window";
import { CheckWindow, type CheckItem } from "@/components/documents/check-window";
import { TypesList, type TypeProblems } from "@/components/documents/types-list";

export type Tab = "check" | "people" | "all" | "what";

export type PersonRow = {
  id: string;
  name: string;
  roleNames: string;
  roles: string[];
  cells: Record<string, Cell>;
  /** Per document: its rule (to upload it from the cell), the one that counts and the one waiting to be checked. */
  acts: Record<string, { rule: DocRule; current: TeamDocument | null; waiting: TeamDocument | null }>;
  /** Something red: missing, expired or sent back. */
  fix: boolean;
};

const CELL: Record<Cell, { icon: React.ReactNode; label: string }> = {
  valid: { icon: <CheckCircle2 className="size-[18px] text-[#639922]" strokeWidth={2} />, label: "Valid" },
  soon: { icon: <Clock className="size-[18px] text-nq-warnfill" strokeWidth={2} />, label: "Expires in 30 days or less" },
  bad: { icon: <AlertCircle className="size-[18px] text-nq-badfill" strokeWidth={2} />, label: "Missing, expired or sent back" },
  waiting: { icon: <Hourglass className="size-[18px] text-nq-acc" strokeWidth={2} />, label: "Waiting to be checked" },
  optional: { icon: <CircleDashed className="size-[18px] text-nq-line2" strokeWidth={2} />, label: "Optional, not given" },
  na: { icon: <span className="text-nq-ink3">·</span>, label: "Not asked of this person" },
};

/**
 * Master Data -> Documents (Irene, 04-05/12/2026; docs/base-documentos.md): To check, By person and What we ask for.
 * The SAME screen for the Service Admin (the whole team) and the coordinator (her educators, without What we ask for
 * unless her service gives her MASTER_DATA.DOCUMENTS.MANAGE).
 * Training (People; docs/base-training.md) is this screen too, with its words and one more tab, All training.
 */
export function DocumentsScreen({
  initialTab,
  toCheck,
  links,
  people,
  columns,
  roleFilters,
  types,
  roles,
  canManage,
  problems,
  baseToCopy,
  canOpenTeam,
  dates,
  meId,
  serviceId,
  area = "document",
  all,
  courses,
}: {
  area?: Area;
  /** Training: the list of the tab "All training". */
  all?: React.ReactNode;
  /** Training: our published courses. */
  courses?: { value: string; label: string }[];
  initialTab: Tab;
  toCheck: CheckItem[];
  links: Record<string, string>;
  people: PersonRow[];
  columns: { id: string; name: string }[];
  roleFilters: { value: string; label: string }[];
  types: DocumentType[];
  roles: { value: string; label: string }[];
  canManage: boolean;
  problems: TypeProblems;
  baseToCopy: DocumentType[];
  canOpenTeam: boolean;
  dates: Dates;
  meId: string;
  serviceId: string;
}) {
  const [tab, setTab] = useState<Tab>(initialTab === "what" && !canManage ? "check" : initialTab);
  const [checking, setChecking] = useState<CheckItem | null>(null);
  const [uploading, setUploading] = useState<{ person: PersonRow; rule: DocRule; correct?: TeamDocument } | null>(null);
  const [viewing, setViewing] = useState<{ person: PersonRow; item: ViewItem } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [onlyFix, setOnlyFix] = useState(false);
  const [search, setSearch] = useState("");

  const training = area === "training";
  const noun = training ? "certificate" : "document";
  const tabs: { key: Tab; label: string; count?: number }[] = [
    { key: "check", label: "To check", count: toCheck.length },
    { key: "people", label: "By person" },
    ...(all ? [{ key: "all" as const, label: "All training" }] : []),
    ...(canManage ? [{ key: "what" as const, label: "What we ask for" }] : []),
  ];
  const shownPeople = people.filter(
    (p) =>
      (!role || p.roles.includes(role)) &&
      (!onlyFix || p.fix) &&
      (!search.trim() || p.name.toLowerCase().includes(search.trim().toLowerCase())),
  );
  const fmt = (d: string) => formatDate(d, dates.dateFormat, dates.timeZone);
  const router = useRouter();
  const openPerson = (id: string) => router.push(`/master-data/the-team/${id}`);

  /**
   * What a click on an icon of By person does (Irene, 05/12/2026: "si le doy a uno de los iconos me debería dejar crear
   * si está pendiente… como coordinadora puedo tener que hacer esta operación muchas veces"): the same as the button of
   * that line in her Documents. Missing, expired, sent back or optional: upload it for her. Waiting: check it (or see
   * it, if somebody else checks it). Valid or expiring: see it, with Correct details and upload the new one (Irene,
   * 05/12/2026: "si le doy a uno verde debería ver el documento… igual si está en amarillo"). Not asked: the row opens her.
   */
  function cellAction(p: PersonRow, typeId: string): { label: string; run: () => void } | null {
    const act = p.acts[typeId];
    const cell = p.cells[typeId] ?? "na";
    if (!act) return null;
    const see = (doc: TeamDocument, waiting: boolean) => ({
      label: `See ${act.rule.name} of ${p.name}`,
      run: () => setViewing({ person: p, item: { doc, personName: p.name, rule: act.rule, waiting } }),
    });
    if (cell === "waiting" && act.waiting) {
      const item = toCheck.find((c) => c.doc.id === act.waiting!.id);
      return item ? { label: `Check ${act.rule.name} of ${p.name}`, run: () => setChecking(item) } : see(act.waiting, true);
    }
    const accepts = act.rule.acceptsCertificate;
    if ((cell === "valid" || cell === "soon") && act.current) {
      const done = act.current.course;
      if (!done) return see(act.current, false);
      // Our course completed has no file: its certificate. About to expire, a newer one from outside can be uploaded.
      if (cell === "valid" || !accepts) {
        return {
          label: `Certificate of ${act.rule.name} of ${p.name}`,
          run: () => router.push(`/people/courses/certificate/${done.enrolmentId}`),
        };
      }
    }
    if (accepts && (cell === "bad" || cell === "soon" || cell === "optional")) {
      return { label: `Upload ${act.rule.name} for ${p.name}`, run: () => setUploading({ person: p, rule: act.rule }) };
    }
    return null;
  }

  const labelOf = (k: Cell) => (training && k === "soon" ? "Renew soon" : CELL[k].label);

  // To check: the common list (docs/base-listas.md). A click on a row opens the check window.
  const checkRows: ListRow[] = toCheck.map((c) => {
    const doc = c.rule.typeId ? c.rule.name : `Other: ${c.rule.name}`;
    const about = isCorrection(c.doc, c.before)
      ? "Correction of the details, same file"
      : !c.rule.typeId
        ? "Not asked by the service"
        : c.before
          ? c.before.expiresOn
            ? `Replaces the one ${c.before.expiresOn < dates.today ? "that expired" : "valid until"} ${fmt(c.before.expiresOn)}`
            : "Replaces the one confirmed before"
          : "The first one";
    const uploaded = formatDateTime(c.doc.createdAt, dates.dateFormat, dates.timeZone);
    return {
      id: c.doc.id,
      onClick: () => setChecking(c),
      cells: {
        person: {
          value: c.personName,
          also: c.personRoles,
          show: (
            <>
              <p className="font-medium">{c.personName}</p>
              <p className="text-xs text-nq-ink3">{c.personRoles}</p>
            </>
          ),
        },
        document: {
          value: doc,
          also: about,
          show: (
            <>
              <p className="font-medium">{doc}</p>
              <p className="text-xs text-nq-ink3">{about}</p>
            </>
          ),
        },
        uploaded: {
          value: formatDate(c.doc.createdAt, "yyyy-mm-dd", dates.timeZone),
          also: uploaded,
          show: <span className="text-nq-ink2">{uploaded}</span>,
        },
        check: {
          show: (
            <Button
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                setChecking(c);
              }}
            >
              Check
            </Button>
          ),
        },
      },
    };
  });

  return (
    <div>
      <Notice message={notice} onClose={() => setNotice(null)} />
      <div className="mb-[18px] flex gap-0.5 border-b border-nq-line2">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={cn(
              "-mb-px inline-flex items-center gap-1.5 border-b-2 px-3.5 py-2.5 text-sm",
              tab === t.key ? "border-nq-ink font-medium text-nq-ink" : "border-transparent text-nq-ink2",
            )}
          >
            {t.label}
            {t.count ? <span className="rounded-full bg-nq-accbg px-1.5 text-[11px] text-nq-acc">{t.count}</span> : null}
          </button>
        ))}
      </div>

      {tab === "all" && all}

      {tab === "check" && (
        <>
          <DataList
            id="check"
            columns={[
              { key: "person", label: "Person" },
              { key: "document", label: training ? "Training" : "Document" },
              { key: "uploaded", label: "Uploaded", type: "date" },
              { key: "check", label: "", align: "right" },
            ]}
            rows={checkRows}
            noun={[noun, `${noun}s`]}
            empty="Nothing to check. You're all caught up."
          />
          <p className="mt-3.5 rounded-lg bg-[#FAFAF8] px-3 py-2.5 text-[12.5px] text-nq-ink2">
            What the team uploads waits here until somebody checks it. An educator&apos;s {noun}s can be checked by any of
            her coordinators or by the Service Admin; everybody else&apos;s, by the Service Admin.{" "}
            {training ? "While it waits, it is not asked of them again." : "Until the new one is checked, the one before still counts."}
          </p>
        </>
      )}

      {tab === "people" && (
        <>
          <div className="mb-3.5 flex flex-wrap items-center gap-2.5">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name"
              className="h-9 w-56 rounded-lg border border-nq-line2 bg-white px-3 text-[13px]"
            />
            {roleFilters.length > 1 && (
              <div className="flex flex-wrap gap-1.5">
                {[{ value: "", label: "Everyone" }, ...roleFilters].map((r) => (
                  <button
                    key={r.value}
                    type="button"
                    onClick={() => setRole(r.value || null)}
                    className={cn(
                      "rounded-lg border px-3 py-1.5 text-[13px]",
                      (role ?? "") === r.value ? "border-nq-ink bg-nq-ink text-white" : "border-nq-line2 bg-white",
                    )}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            )}
            <label className="ml-auto flex items-center gap-2 text-[13px]">
              <input type="checkbox" checked={onlyFix} onChange={(e) => setOnlyFix(e.target.checked)} />
              Only people with something to fix
            </label>
          </div>
          <Panel className="overflow-x-auto px-0 py-0">
            {people.length === 0 ? (
              <p className="px-5 py-4 text-[13px] text-nq-ink3">
                Nobody to show. A coordinator sees the educators she coordinates (The Team, Her team).
              </p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-[#FAFAF8] text-[11.5px] leading-tight text-nq-ink2">
                    <th className="px-4 py-2.5 text-left font-medium">Person</th>
                    {columns.map((c) => (
                      <th key={c.id} className="max-w-28 px-2 py-2.5 text-center align-bottom font-medium">
                        {c.name}
                      </th>
                    ))}
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {shownPeople.map((p) => (
                    <tr
                      key={p.id}
                      onClick={canOpenTeam ? () => openPerson(p.id) : undefined}
                      className={cn("border-t border-nq-line", canOpenTeam && "cursor-pointer hover:bg-nq-page")}
                    >
                      <td className="px-4 py-2.5">
                        <p className="font-medium">{p.name}</p>
                        <p className="text-xs text-nq-ink3">{p.roleNames}</p>
                      </td>
                      {columns.map((c) => {
                        const key = p.cells[c.id] ?? "na";
                        const cell = { ...CELL[key], label: labelOf(key) };
                        const action = cellAction(p, c.id);
                        return (
                          <td key={c.id} className="px-2 py-1.5 text-center" title={action ? `${cell.label} · ${action.label}` : cell.label}>
                            {action ? (
                              <button
                                type="button"
                                aria-label={action.label}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  action.run();
                                }}
                                className="inline-flex rounded-md p-1.5 hover:bg-nq-accbg"
                              >
                                {cell.icon}
                              </button>
                            ) : (
                              <span className="inline-flex justify-center p-1.5">{cell.icon}</span>
                            )}
                          </td>
                        );
                      })}
                      <td className="px-4 py-2.5 text-right">
                        {canOpenTeam && (
                          <Link
                            href={`/master-data/the-team/${p.id}`}
                            onClick={(e) => e.stopPropagation()}
                            className="text-[13px] text-nq-acc"
                          >
                            Open
                          </Link>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Panel>
          <div className="mt-3 flex flex-wrap gap-4 text-xs text-nq-ink2">
            {(Object.keys(CELL) as Cell[]).map((k) => (
              <span key={k} className="inline-flex items-center gap-1.5">
                {CELL[k].icon}
                {labelOf(k)}
              </span>
            ))}
          </div>
          {training && (
            <p className="mt-3.5 rounded-lg bg-[#FAFAF8] px-3 py-2.5 text-[12.5px] text-nq-ink2">
              A click on an icon opens it. On a red or dashed one you can upload the certificate they already have (it
              counts as checked by you): the way to bring in what was done before.
            </p>
          )}
          {canOpenTeam && (
            <p className="mt-3.5 rounded-lg bg-[#FAFAF8] px-3 py-2.5 text-[12.5px] text-nq-ink2">
              A click on an icon opens that document: a green or orange one shows it (and lets you correct it or upload the
              new one); a red or dashed one uploads it for her (for example a paper copy), counted as checked by you; the
              hourglass checks it. A click anywhere else on a person (or &quot;Open&quot;) goes to her in The Team.
            </p>
          )}
        </>
      )}

      {tab === "what" && canManage && (
        <TypesList
          area={area}
          courses={courses}
          scope="service"
          types={types}
          roles={roles}
          canEdit
          problems={problems}
          baseToCopy={baseToCopy}
        />
      )}

      <UploadWindow
        open={uploading !== null}
        onClose={() => setUploading(null)}
        onDone={(m) => {
          setUploading(null);
          setNotice(m);
        }}
        rule={uploading?.rule ?? null}
        correct={uploading?.correct ?? null}
        links={links}
        personId={uploading?.person.id ?? ""}
        personName={uploading?.person.name ?? ""}
        forMe={uploading?.person.id === meId}
        serviceId={serviceId}
        dates={dates}
        area={area}
      />
      <DocumentWindow
        item={viewing?.item ?? null}
        links={links}
        dates={dates}
        onClose={() => setViewing(null)}
        onCorrect={
          viewing && !viewing.item.waiting
            ? (i) => {
                setUploading({ person: viewing.person, rule: i.rule, correct: i.doc });
                setViewing(null);
              }
            : undefined
        }
        onUpload={
          viewing && !viewing.item.waiting && viewing.item.rule.acceptsCertificate
            ? (i) => {
                setUploading({ person: viewing.person, rule: i.rule });
                setViewing(null);
              }
            : undefined
        }
      />
      <CheckWindow
        item={checking}
        links={links}
        dates={dates}
        onClose={() => setChecking(null)}
        onDone={(m) => {
          setChecking(null);
          setNotice(m);
        }}
      />
    </div>
  );
}
