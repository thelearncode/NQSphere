"use client";

import { useState } from "react";
import {
  Archive,
  Armchair,
  Car,
  MoreHorizontal,
  Paperclip,
  PawPrint,
  Pencil,
  Plus,
  RotateCcw,
  Smartphone,
  Trash2,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FormError, Notice } from "@/components/app-shell/form-parts";
import { Modal } from "@/components/app-shell/modal";
import { useAction } from "@/components/app-shell/use-action";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
import { FormSheet } from "@/components/forms/form-sheet";
import { approvalCell, ApprovalStrip } from "@/components/forms/record-approval";
import { approvalPrintLines, type ApprovalTexts, type ApprovalView } from "@/lib/forms/approval-lines";
import { cn } from "@/lib/utils";
import { formatDate, formatDateTime, type DateFormat } from "@/lib/date-format";
import { recordName } from "@/lib/forms/answers";
import { localToday } from "@/lib/forms/dates";
import { recordCell, recordColumns } from "@/lib/forms/list-columns";
import { deleteRecord, setRecordArchived } from "@/lib/forms/answer-actions";
import type { Answers, FileAnswer, FormContent, FormContext } from "@/lib/forms/types";

// THE list of the records of a master that is a list per educator (her animals; later her vehicles, the other adults,
// her devices...). docs/base-animals.md, 05/12/2026; the list is the common one (docs/base-listas.md):
//   - First column: the photo and the name (system questions). Then the questions marked "Show in the list" in the
//     design of the service; if none is marked, the first three. Then how many files (questions of type Files).
//   - Active | Archived (n). A click opens the sheet in a window (Irene, 30/11/2026: "prefiero como estaba en pantalla
//     flotante"). The three dots: Edit, Archive; archived: Restore, Delete.
// The same screen for the educator (her own) and from her file (the Service Admin, her coordinators, who only see).
// Lists with approval (Digital Devices, docs/base-digital-devices.md): an Approval column, the strip above the sheet and
// the panel to decide (components/forms/record-approval.tsx); Archive asks why, and what was approved once is not deleted.

export type ListItemView = {
  id: string;
  answers: Answers;
  archived: boolean;
  updatedAt: string;
  archivedAt?: string | null;
  archivedReason?: string | null;
  archivedBy?: string | null;
  approval?: ApprovalView | null;
  /** Only in a summary (who only sees her records, Other Adults): the age the database worked out. */
  age?: number | null;
};

const ICONS: Record<string, LucideIcon> = {
  paw: PawPrint,
  smartphone: Smartphone,
  "user-plus": UserPlus,
  car: Car,
  armchair: Armchair,
};

export type RecordListViewProps = {
  kindKey: string;
  ownerId: string;
  /** Title of the sheet ("Animal Registration Form"). */
  sheetTitle: string;
  /** Who the records belong to: ["Educator", "Sarah Jones"]. */
  about: [string, string];
  /** What one record is called, as the first column and the line under the title: "Animal". */
  itemLabel: string;
  noun: [string, string];
  icon: keyof typeof ICONS;
  nameKey: string;
  /** With a last name (Other Adults): the name is both. */
  lastNameKey?: string;
  photoKey?: string;
  /** A date of birth: the list shows the age (Other Adults). */
  ageKey?: string;
  /**
   * She only sees a summary (who only sees the records of the educator, Other Adults; Irene, 05/12/2026): these columns, and a
   * row does not open.
   */
  summaryKeys?: string[];
  /** "Print the list" (and Export) above the list: its title on paper (Other Adults, docs/base-other-adults.md). */
  printTitle?: string;
  /** What the approval says (lib/forms/approval-lines.ts): with conditions of use or not, notes. */
  approvalTexts?: ApprovalTexts;
  content: FormContent;
  ctx: FormContext;
  items: ListItemView[];
  links: Record<string, string>;
  canEdit: boolean;
  canAdd: boolean;
  serviceId: string;
  serviceName?: string;
  dateFormat: DateFormat;
  timeZone: string;
  /** The list has approval: the Approval column and the strip. */
  approval?: boolean;
  /** Saving approves at once, and a waiting record can be decided here (her coordinator or the Service Admin). */
  canApprove?: boolean;
  /** Archive asks why (Digital Devices: the authorisation ended). */
  archiveReasons?: { key: string; label: string }[];
  /**
   * A number the app counts for each record, as a column after the questions (Vehicles: how many of her car seats are
   * "Used in" it; docs/base-transport.md, point 1). Not a question of the design.
   */
  counts?: { label: string; byId: Record<string, number> };
  /** A record to open at once (a link from Approvals or To do). */
  openId?: string;
};

type Open = { mode: "view" | "edit"; id: string } | { mode: "new" } | null;

const fileCount = (content: FormContent, answers: Answers) =>
  content.sections
    .flatMap((s) => s.fields)
    .filter((f) => f.type === "files")
    .reduce((n, f) => n + (Array.isArray(answers[f.key]) ? (answers[f.key] as FileAnswer[]).length : 0), 0);

export function RecordListView(props: RecordListViewProps) {
  const { content, items, nameKey, photoKey, noun } = props;
  // A record opened from a link (Approvals, To do) shows its own tab behind: Archived if it is archived.
  const [showArchived, setShowArchived] = useState(() => Boolean(props.openId && props.items.find((i) => i.id === props.openId)?.archived));
  const [open, setOpen] = useState<Open>(() =>
    props.openId && props.items.some((i) => i.id === props.openId) ? { mode: "view", id: props.openId } : null,
  );
  const [archiving, setArchiving] = useState<ListItemView | null>(null);
  const [reason, setReason] = useState("");
  const [deleting, setDeleting] = useState<ListItemView | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const { pending, error, setError, run } = useAction();
  const Icon = ICONS[props.icon] ?? PawPrint;

  const archived = items.filter((i) => i.archived);
  const shown = items.filter((i) => i.archived === showArchived);
  const shape = { nameKey, lastNameKey: props.lastNameKey, ageKey: props.ageKey };
  const summary = props.summaryKeys;
  const fields = recordColumns(content, shape, summary);
  const hasFiles = !summary && content.sections.some((s) => s.fields.some((f) => f.type === "files"));
  const nameOf = (i: ListItemView) => recordName(i.answers, nameKey, props.lastNameKey) || "(no name)";

  function photoOf(i: ListItemView) {
    const photos = photoKey && Array.isArray(i.answers[photoKey]) ? (i.answers[photoKey] as FileAnswer[]) : [];
    const src = photos.map((p) => props.links[p.path]).find(Boolean);
    return src ? (
      // eslint-disable-next-line @next/next/no-img-element -- a private photo behind a link that expires
      <img src={src} alt="" className="size-11 shrink-0 rounded-[10px] border border-nq-line object-cover" />
    ) : (
      <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-nq-page text-nq-ink3">
        <Icon className="size-5" strokeWidth={1.75} />
      </span>
    );
  }

  const dates = { dateFormat: props.dateFormat, timeZone: props.timeZone };
  const today = localToday();
  const texts: ApprovalTexts = props.approvalTexts ?? { conditions: false };
  const reasons = props.archiveReasons;
  const showEnded = showArchived && Boolean(reasons);
  const reasonLabel = (key: string | null | undefined) => reasons?.find((r) => r.key === key)?.label ?? key ?? "";
  // What was approved once stays archived as the record of that approval (docs/base-digital-devices.md, point 10).
  const canDelete = (i: ListItemView) => !props.approval || !i.approval?.approvedAt;

  const columns: ListColumn[] = [
    { key: "name", label: props.itemLabel },
    ...fields.map(
      (f): ListColumn => ({ key: f.key, label: f.label, type: f.type, align: f.type === "number" ? "right" : undefined }),
    ),
    ...(props.counts
      ? [{ key: "counted", label: props.counts.label, type: "number" as const, align: "right" as const, className: "w-28" }]
      : []),
    ...(props.approval ? [{ key: "approval", label: "Approval" }] : []),
    ...(showEnded ? [{ key: "ended", label: "Ended" }] : []),
    ...(hasFiles ? [{ key: "files", label: "Files", type: "number" as const, align: "right" as const, className: "w-20" }] : []),
    ...(props.canEdit ? [{ key: "menu", label: "", className: "w-12" }] : []),
  ];

  const archive = (i: ListItemView, on: boolean) => {
    if (on && reasons) {
      setReason("");
      setError(null);
      setArchiving(i);
      return;
    }
    run(() => setRecordArchived(props.kindKey, i.id, on), setNotice);
  };

  const rows: ListRow[] = shown.map((i) => {
    const name = nameOf(i);
    const cells: ListRow["cells"] = {
      name: {
        value: name,
        show: (
          <span className="flex items-center gap-3">
            {photoOf(i)}
            <span className="font-medium">{name}</span>
          </span>
        ),
      },
    };
    for (const f of fields) {
      const c = recordCell(f, i, shape, { ...dates, today });
      cells[f.key] =
        c.value === null
          ? { value: null, show: <span className="text-nq-ink3">—</span> }
          : {
              value: c.value,
              text: [c.text, c.note].filter(Boolean).join(" · "),
              also: f.type === "date" ? c.text : undefined,
              // A date that expires or a birthday that comes near: orange, red once passed (lib/forms/dates.ts).
              show: c.note ? (
                <span className="block">
                  {c.text}
                  <span className={cn("block text-xs font-medium", c.tone === "bad" ? "text-nq-bad" : "text-nq-warn")}>
                    {c.note}
                  </span>
                </span>
              ) : (
                c.text
              ),
            };
    }
    if (props.counts) {
      const n = props.counts.byId[i.id] ?? 0;
      cells.counted = { value: n, show: n ? String(n) : <span className="text-nq-ink3">0</span> };
    }
    if (props.approval) cells.approval = approvalCell(i.approval ?? null, dates);
    if (showEnded) {
      const label = reasonLabel(i.archivedReason);
      const when = i.archivedAt ? formatDate(i.archivedAt, props.dateFormat, props.timeZone) : "";
      const by = [i.archivedBy, when].filter(Boolean).join(" · ");
      cells.ended = {
        value: label || null,
        also: by,
        text: [label, by].filter(Boolean).join(" · "),
        show: (
          <span className="block">
            {label || <span className="text-nq-ink3">—</span>}
            {by && <span className="mt-0.5 block text-xs text-nq-ink3">{by}</span>}
          </span>
        ),
      };
    }
    if (hasFiles) {
      const n = fileCount(content, i.answers);
      cells.files = {
        value: n,
        show: n ? (
          <span className="inline-flex items-center gap-1">
            <Paperclip className="size-3.5 text-nq-ink3" strokeWidth={1.75} />
            {n}
          </span>
        ) : (
          <span className="text-nq-ink3">0</span>
        ),
      };
    }
    if (props.canEdit) {
      cells.menu = {
        show: (
          <span onClick={(e) => e.stopPropagation()} className="flex justify-end">
            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label={`Options for ${name}`}
                className="rounded-md p-1 text-nq-ink3 hover:bg-nq-hover hover:text-nq-ink2"
              >
                <MoreHorizontal className="size-4" strokeWidth={1.75} />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="bg-white">
                {i.archived ? (
                  <>
                    <DropdownMenuItem onSelect={() => archive(i, false)}>
                      <RotateCcw strokeWidth={1.75} /> Restore
                    </DropdownMenuItem>
                    {canDelete(i) && (
                      <DropdownMenuItem onSelect={() => setDeleting(i)} className="text-nq-bad focus:text-nq-bad">
                        <Trash2 strokeWidth={1.75} /> Delete
                      </DropdownMenuItem>
                    )}
                  </>
                ) : (
                  <>
                    <DropdownMenuItem onSelect={() => setOpen({ mode: "edit", id: i.id })}>
                      <Pencil strokeWidth={1.75} /> Edit
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => archive(i, true)}>
                      <Archive strokeWidth={1.75} /> Archive
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </span>
        ),
      };
    }
    return { id: i.id, cells, onClick: summary ? undefined : () => setOpen({ mode: "view", id: i.id }) };
  });

  const current = open && open.mode !== "new" ? items.find((i) => i.id === open.id) : undefined;
  const close = () => {
    setOpen(null);
    // Opened from a link (?open=id): take it out of the address, so reloading the page does not open it again.
    if (props.openId) {
      const url = new URL(window.location.href);
      url.searchParams.delete("open");
      window.history.replaceState(null, "", url);
    }
  };
  const endedLine = (i: ListItemView): [string, string] => [
    "Ended",
    [reasonLabel(i.archivedReason), i.archivedAt && formatDate(i.archivedAt, props.dateFormat, props.timeZone)]
      .filter(Boolean)
      .join(" · "),
  ];
  const sheetName = current ? nameOf(current) : `New ${props.itemLabel.toLowerCase()}`;
  const aboutLine = `${props.about[0]}: ${props.about[1]}`;
  const saveLabel = props.approval ? (props.canApprove ? "Save and approve" : "Save and send for approval") : undefined;

  return (
    <div>
      <Notice message={notice} onClose={() => setNotice(null)} />
      <FormError message={error && !deleting && !archiving ? error : null} />
      <DataList
        id={props.kindKey}
        columns={columns}
        rows={rows}
        noun={showArchived ? [`archived ${noun[0]}`, `archived ${noun[1]}`] : noun}
        empty={showArchived ? `No archived ${noun[1]}.` : `No ${noun[1]} yet.`}
        output={
          props.printTitle
            ? {
                title: props.printTitle,
                lines: [aboutLine, ...(showArchived ? ["Archived"] : [])],
                fileName: `${props.printTitle} - ${props.about[1]}`,
              }
            : undefined
        }
        actions={
          <>
            <span className="inline-flex overflow-hidden rounded-lg border border-nq-line2 bg-white text-[13px]">
              {[false, true].map((a) => (
                <button
                  key={String(a)}
                  type="button"
                  onClick={() => setShowArchived(a)}
                  className={cn("px-3 py-1.5", showArchived === a ? "bg-nq-ink text-white" : "text-nq-ink2 hover:bg-nq-hover")}
                >
                  {a ? `Archived (${archived.length})` : "Active"}
                </button>
              ))}
            </span>
            {props.canAdd && (
              <Button type="button" size="sm" onClick={() => setOpen({ mode: "new" })}>
                <Plus className="size-4" strokeWidth={1.75} /> Add {noun[0]}
              </Button>
            )}
          </>
        }
      />

      <Modal open={open !== null} onClose={close} title={sheetName} wide>
        {open?.mode === "new" ? (
          <FormSheet
            key="new"
            kindKey={props.kindKey}
            createFor={props.ownerId}
            title={props.sheetTitle}
            subtitle={aboutLine}
            note="Not saved yet."
            content={content}
            answers={{}}
            links={{}}
            ctx={props.ctx}
            serviceId={props.serviceId}
            serviceName={props.serviceName}
            canEdit={props.canAdd}
            saveLabel={saveLabel}
            startEditing
            dateFormat={props.dateFormat}
            timeZone={props.timeZone}
            onSaved={(message) => {
              setNotice(message);
              close();
            }}
            onCancel={close}
          />
        ) : current ? (
          <FormSheet
            key={current.id}
            kindKey={props.kindKey}
            recordId={current.id}
            title={props.sheetTitle}
            subtitle={`${aboutLine} · ${props.itemLabel}: ${nameOf(current)}${current.archived ? " · Archived" : ""}`}
            note={`Last changed ${formatDateTime(current.updatedAt, props.dateFormat, props.timeZone)}`}
            serviceName={props.serviceName}
            printLines={[
              props.about,
              [props.itemLabel, nameOf(current)],
              ["Last changed", formatDate(current.updatedAt, props.dateFormat, props.timeZone)],
              ...(props.approval ? approvalPrintLines(current.approval ?? null, dates, texts) : []),
              ...(current.archived && reasons ? [endedLine(current)] : []),
            ]}
            saveLabel={saveLabel}
            top={
              props.approval ? (
                <ApprovalStrip
                  texts={texts}
                  key={current.approval?.requestId ?? current.id}
                  approval={current.approval ?? null}
                  canApprove={Boolean(props.canApprove) && !current.archived}
                  content={content}
                  answers={current.answers}
                  dateFormat={props.dateFormat}
                  timeZone={props.timeZone}
                  onDecided={(message) => {
                    setNotice(message);
                    close();
                  }}
                />
              ) : undefined
            }
            content={content}
            answers={current.answers}
            links={props.links}
            ctx={props.ctx}
            serviceId={props.serviceId}
            canEdit={props.canEdit && !current.archived}
            startEditing={open?.mode === "edit"}
            dateFormat={props.dateFormat}
            timeZone={props.timeZone}
            // Saved: the window closes and the list shows the change, as when adding one (Irene, 05/12/2026: "se tiene
            // que cerrar y actualizar la lista").
            onSaved={(message) => {
              setNotice(message);
              close();
            }}
          />
        ) : null}
      </Modal>

      <Modal
        open={archiving !== null}
        onClose={() => {
          setArchiving(null);
          setError(null);
        }}
        title={`Archive ${archiving ? nameOf(archiving) : ""}?`}
      >
        <div className="space-y-3.5">
          <p className="text-sm text-nq-ink2">
            Why is it no longer used? Its authorisation ends today, and its sheet stays archived.
          </p>
          <div className="space-y-1.5">
            {reasons?.map((r) => (
              <label key={r.key} className="flex items-center gap-2 text-sm">
                <input type="radio" name="archive-reason" checked={reason === r.key} onChange={() => setReason(r.key)} />
                {r.label}
              </label>
            ))}
          </div>
          <FormError message={error} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" disabled={pending} onClick={() => setArchiving(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={pending || !reason}
              onClick={() =>
                archiving &&
                run(
                  () => setRecordArchived(props.kindKey, archiving.id, true, reason),
                  (message) => {
                    setNotice(message);
                    setArchiving(null);
                  },
                )
              }
            >
              {pending ? "Archiving..." : "Archive"}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={deleting !== null}
        onClose={() => {
          setDeleting(null);
          setError(null);
        }}
        title={`Delete ${deleting ? nameOf(deleting) : ""}?`}
      >
        <div className="space-y-3.5">
          <p className="text-sm text-nq-ink2">
            Its sheet, photos and files are deleted for good. This can&apos;t be undone.
          </p>
          <FormError message={error} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" disabled={pending} onClick={() => setDeleting(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={pending}
              onClick={() =>
                deleting &&
                run(
                  () => deleteRecord(props.kindKey, deleting.id),
                  (message) => {
                    setNotice(message);
                    setDeleting(null);
                  },
                )
              }
            >
              {pending ? "Deleting..." : "Delete"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
