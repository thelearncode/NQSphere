"use client";

import { useState } from "react";
import { FileText, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Pill } from "@/components/app-shell/page-parts";
import { Segmented } from "@/components/app-shell/segmented";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
import { FormError, Notice } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { formatDate } from "@/lib/date-format";
import { daysBetween, isCorrection, type TeamDocument } from "@/lib/documents/types";
import { setDocumentException, withdrawDocument } from "@/lib/documents/actions";
import type { DocItem, DocRule, ExceptionView } from "@/lib/documents/view";
import { cn } from "@/lib/utils";
import { selectClass } from "@/components/app-shell/form-parts";
import { UploadWindow, type Dates } from "@/components/documents/upload-window";
import { CheckWindow, type CheckItem } from "@/components/documents/check-window";
import { DocumentWindow, type ViewItem } from "@/components/documents/document-window";

type Tone = "neutral" | "accent" | "ok" | "warn" | "bad";

const COLUMNS: ListColumn[] = [
  { key: "name", label: "Document" },
  { key: "status", label: "Status" },
  { key: "file", label: "File" },
  { key: "buttons", label: "", align: "right" },
];
const stop = (e: React.MouseEvent) => e.stopPropagation();

/** What a line says about where the person stands, and its button. */
function describe(item: DocItem, dates: Dates): { tone: Tone; text: string; button: string | null; strong: boolean } {
  const s = item.standing;
  const fmt = (d: string) => formatDate(d, dates.dateFormat, dates.timeZone);
  if (s.waiting) {
    const now =
      s.current && s.state !== "expired" && s.current.expiresOn ? `Valid until ${fmt(s.current.expiresOn)} · ` : "";
    const what = isCorrection(s.waiting, s.current) ? "Correction sent" : "New one uploaded";
    return { tone: "accent", text: `${now}${what} ${fmt(s.waiting.createdAt)}, being checked`, button: null, strong: false };
  }
  if (s.sentBack) {
    return { tone: "bad", text: `Sent back: "${s.sentBack.comment ?? ""}"`, button: "Upload again", strong: true };
  }
  const exp = s.current?.expiresOn;
  if (s.state === "expired" && exp) return { tone: item.rule.required ? "bad" : "warn", text: `Expired ${fmt(exp)}`, button: "Upload the new one", strong: true };
  if (s.state === "soon" && exp) {
    const days = daysBetween(dates.today, exp);
    return { tone: "warn", text: `Expires ${fmt(exp)} · ${days === 0 ? "today" : `in ${days} day${days === 1 ? "" : "s"}`}`, button: "Upload the new one", strong: true };
  }
  if (s.state === "valid" && s.current) {
    return {
      tone: "ok",
      text: exp ? `Valid until ${fmt(exp)}` : `Confirmed ${s.current.checkedAt ? fmt(s.current.checkedAt) : ""}`,
      button: item.other ? null : "Replace",
      strong: false,
    };
  }
  // Details came from an Excel (the WWC of the bulk upload) and the file is still to come: red, as missing (Irene,
  // 18/12/2026: "Card to upload" is red).
  const waitingFile = item.rule.pending;
  if (waitingFile) {
    const bits = [waitingFile.number ? `number ${waitingFile.number}` : null, waitingFile.expiresOn ? `valid until ${fmt(waitingFile.expiresOn)}` : null].filter(Boolean);
    return { tone: item.rule.required ? "bad" : "warn", text: `Card to upload${bits.length ? ` · ${bits.join(" · ")}` : ""}`, button: "Upload the card", strong: true };
  }
  return item.rule.required
    ? { tone: "bad", text: "Missing", button: "Upload", strong: true }
    : { tone: "neutral", text: "Optional · not uploaded", button: "Upload", strong: false };
}

/** A line that asks for something: missing, expired, about to, sent back or waiting to be checked. */
const needsAction = (item: DocItem, dates: Dates) => Boolean(item.standing.waiting) || describe(item, dates).strong;

/**
 * The documents of one person: what the service asks of her and her other documents. The SAME list for My Documents
 * (forMe) and for her file in The Team (who can check her documents uploads for her and checks there too). Irene,
 * 04/12/2026: one screen for every role.
 */
export function PersonDocuments({
  items,
  links,
  personId,
  personName,
  personRoles,
  forMe,
  canCheck,
  serviceId,
  dates,
  exceptions,
  focus = false,
}: {
  items: DocItem[];
  links: Record<string, string>;
  personId: string;
  personName: string;
  personRoles: string;
  forMe: boolean;
  /** May check (and upload for) this person. */
  canCheck: boolean;
  serviceId: string;
  dates: Dates;
  /**
   * Only for who manages what we ask for (MASTER_DATA.DOCUMENTS.MANAGE): ask her for one more document, or stop asking
   * her for one (Irene, 05/12/2026: exceptions person by person, both ways, by the FDC admin).
   */
  exceptions?: ExceptionView;
  /** In her file: first only what asks for something, with "All" beside it (Irene, 16/12/2026: she may have 30). */
  focus?: boolean;
}) {
  const [show, setShow] = useState<"todo" | "all">("todo");
  const [upload, setUpload] = useState<{ rule: DocRule | null; correct?: TeamDocument } | null>(null);
  const [adding, setAdding] = useState("");
  const [addingRequired, setAddingRequired] = useState(true);
  const [check, setCheck] = useState<CheckItem | null>(null);
  const [view, setView] = useState<ViewItem | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const { pending, error, run } = useAction();
  const canUpload = forMe || canCheck;
  const asked = items.filter((i) => !i.other);
  const toDo = asked.filter((i) => needsAction(i, dates));
  // Nothing to do: the whole list, without the choice.
  const listed = focus && show === "todo" && toDo.length > 0 ? toDo : asked;
  const others = items.filter((i) => i.other);

  function done(message: string) {
    setUpload(null);
    setCheck(null);
    setNotice(message);
  }

  /** One line of the list (the common list, docs/base-listas.md). A click does what its button does. */
  function row(item: DocItem): ListRow {
    const d = describe(item, dates);
    const s = item.standing;
    const shownDoc = s.waiting ?? s.sentBack ?? s.current;
    const file = shownDoc?.files[0];
    const link = file ? links[file.path] : undefined;
    const toCheck = s.waiting && canCheck && !forMe ? () => setCheck({ doc: s.waiting!, personName, personRoles, rule: item.rule, before: s.current }) : null;
    const toUpload = !s.waiting && d.button && canUpload ? () => setUpload({ rule: item.rule }) : null;
    // Correct the number or the dates of the confirmed one, with the same file (Irene, 05/12/2026).
    // A valid or expiring one: a click shows it (Irene, 05/12/2026: "quiero ver el documento").
    const toView =
      !s.waiting && !s.sentBack && s.current && (s.state === "valid" || s.state === "soon")
        ? () => setView({ doc: s.current!, personName, rule: item.rule })
        : null;
    const toCorrect = !s.waiting && s.current && canUpload ? () => setUpload({ rule: item.rule, correct: s.current! }) : null;
    return {
      id: item.key,
      onClick: toCheck ?? toView ?? toUpload ?? undefined,
      cells: {
        name: {
          value: item.rule.name,
          also: [!item.other && !item.rule.required ? "Optional" : "", item.onlyHer ? "Asked of her one by one" : ""].join(" "),
          show: (
            <span className="font-medium">
              {item.rule.name}
              {!item.other && !item.rule.required && <span className="ml-2 text-xs font-normal text-nq-ink3">Optional</span>}
              {exceptions && !item.other && item.rule.typeId && (
                <span className="mt-0.5 block text-xs font-normal text-nq-ink3" onClick={stop}>
                  {item.onlyHer ? "Asked of her one by one · " : ""}
                  <button
                    type="button"
                    disabled={pending}
                    className="text-nq-acc hover:underline disabled:opacity-50"
                    onClick={() => run(() => setDocumentException(personId, item.rule.typeId!, item.onlyHer ? null : "skip"), setNotice)}
                  >
                    {item.onlyHer ? "Stop asking her" : "Don't ask her"}
                  </button>
                </span>
              )}
            </span>
          ),
        },
        status: { value: d.text, show: <Pill tone={d.tone}>{d.text}</Pill> },
        file: {
          value: file?.name ?? null,
          show: link ? (
            <a
              href={link}
              target="_blank"
              rel="noreferrer"
              onClick={stop}
              className="inline-flex items-center gap-1 text-[13px] text-nq-acc"
            >
              <FileText className="size-3.5" strokeWidth={1.75} /> View
              {shownDoc && shownDoc.files.length > 1 ? ` (${shownDoc.files.length})` : ""}
            </a>
          ) : (
            <span className="text-nq-ink3">—</span>
          ),
        },
        buttons: {
          show: (
            <span onClick={stop}>
              {toCheck && (
                <Button size="sm" onClick={toCheck}>
                  Check
                </Button>
              )}
              {s.waiting && forMe && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={pending}
                  onClick={() => run(() => withdrawDocument(s.waiting!.id), setNotice)}
                >
                  Withdraw
                </Button>
              )}
              <span className="inline-flex flex-wrap justify-end gap-1.5">
                {toCorrect && (
                  <Button size="sm" variant="outline" onClick={toCorrect}>
                    Correct details
                  </Button>
                )}
                {toUpload && (
                  <Button size="sm" variant={d.strong && forMe ? "default" : "outline"} onClick={toUpload}>
                    {d.button}
                  </Button>
                )}
              </span>
            </span>
          ),
        },
      },
    };
  }

  return (
    <div>
      <Notice message={notice} onClose={() => setNotice(null)} />
      <FormError message={error} />
      <DataList
        id="docs"
        columns={COLUMNS}
        rows={listed.map(row)}
        actions={
          focus && toDo.length > 0 ? (
            <Segmented
              value={show}
              onChange={setShow}
              options={[
                { key: "todo", label: "Needs action", count: toDo.length },
                { key: "all", label: "All", count: asked.length },
              ]}
            />
          ) : undefined
        }
        noun={["document", "documents"]}
        empty={forMe ? "Nothing is asked of you for now." : "Nothing is asked of this person for now."}
        search={asked.length > 8}
      />

      {exceptions && (
        <div className="mt-3 space-y-2 rounded-lg bg-[#FAFAF8] px-3 py-2.5 text-[13px]">
          {exceptions.canAdd.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-nq-ink2">Ask her for another document</span>
              <select
                aria-label="Document to ask her for"
                className={cn(selectClass, "h-8 w-auto min-w-48")}
                value={adding}
                onChange={(e) => setAdding(e.target.value)}
              >
                <option value="">Choose…</option>
                {exceptions.canAdd.map((t) => (
                  <option key={t.typeId} value={t.typeId}>
                    {t.name}
                  </option>
                ))}
              </select>
              <select
                aria-label="Required or optional"
                className={cn(selectClass, "h-8 w-auto")}
                value={addingRequired ? "required" : "optional"}
                onChange={(e) => setAddingRequired(e.target.value === "required")}
              >
                <option value="required">Required</option>
                <option value="optional">Optional</option>
              </select>
              <Button
                size="sm"
                variant="outline"
                disabled={pending || !adding}
                onClick={() =>
                  run(
                    () => setDocumentException(personId, adding, "add", addingRequired),
                    (m) => {
                      setAdding("");
                      setNotice(m);
                    },
                  )
                }
              >
                Ask her
              </Button>
            </div>
          )}
          {exceptions.skipped.length > 0 && (
            <div>
              <p className="text-nq-ink2">Not asked of her, although her roles ask it</p>
              <ul className="mt-1 space-y-1">
                {exceptions.skipped.map((s) => (
                  <li key={s.typeId} className="flex flex-wrap items-center gap-2">
                    <span>{s.name}</span>
                    <span className="text-xs text-nq-ink3">
                      {s.byName ? `${s.byName}, ` : ""}
                      {formatDate(s.createdAt, dates.dateFormat, dates.timeZone)}
                    </span>
                    <button
                      type="button"
                      disabled={pending}
                      className="text-nq-acc hover:underline disabled:opacity-50"
                      onClick={() => run(() => setDocumentException(personId, s.typeId, null), setNotice)}
                    >
                      Ask her again
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {exceptions.canAdd.length === 0 && exceptions.skipped.length === 0 && (
            <p className="text-nq-ink3">She is asked for every document of the list.</p>
          )}
        </div>
      )}

      <p className="mb-3 mt-6 text-[13px] text-nq-ink2">Other documents</p>
      <DataList
        id="other-docs"
        columns={COLUMNS}
        rows={others.map(row)}
        noun={["document", "documents"]}
        empty={forMe ? "Something else you want to keep here, for example a course certificate." : "None."}
        search={others.length > 8}
        actions={
          canUpload ? (
            <Button size="sm" variant="outline" onClick={() => setUpload({ rule: null })}>
              <Upload strokeWidth={1.75} /> Upload another document
            </Button>
          ) : undefined
        }
      />

      <UploadWindow
        open={upload !== null}
        onClose={() => setUpload(null)}
        onDone={done}
        rule={upload?.rule ?? null}
        correct={upload?.correct ?? null}
        links={links}
        personId={personId}
        personName={personName}
        forMe={forMe}
        serviceId={serviceId}
        dates={dates}
      />
      <DocumentWindow
        item={view}
        links={links}
        dates={dates}
        onClose={() => setView(null)}
        onCorrect={
          canUpload
            ? (i) => {
                setView(null);
                setUpload({ rule: i.rule, correct: i.doc });
              }
            : undefined
        }
        onUpload={
          // An other document is not replaced: a new one is another document.
          canUpload && view?.rule.typeId
            ? (i) => {
                setView(null);
                setUpload({ rule: i.rule });
              }
            : undefined
        }
      />
      <CheckWindow item={check} links={links} dates={dates} onClose={() => setCheck(null)} onDone={done} />
    </div>
  );
}
