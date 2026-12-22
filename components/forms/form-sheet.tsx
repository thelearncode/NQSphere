"use client";

import { useImperativeHandle, useState } from "react";
import { Camera, FileText, Paperclip, Pencil, Plus, Printer, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AddressFields, emptyAddress, type AddressValue } from "@/components/address-fields";
import { FormError, Notice, textareaClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { cn } from "@/lib/utils";
import { fail, type ActionResult } from "@/lib/action-result";
import { formatDate, type DateFormat } from "@/lib/date-format";
import { createClient } from "@/lib/supabase/client";
import { createRecord, saveAnswers } from "@/lib/forms/answer-actions";
import { printHtml, type PrintInput } from "@/lib/forms/print-html";
import { printDocument } from "@/components/forms/print-document";
import { FoldBody, FoldToggle, useFold } from "@/components/app-shell/fold";
import { TableGroup, TableInput, TableView } from "@/components/forms/table-field";
import { useUnsavedChanges } from "@/components/forms/use-unsaved";
import { DATES_SECTION } from "@/lib/care-plans/model";
import { answerText, sectionShows, visibleKeys } from "@/lib/forms/answers";
import { expiryAfterText, expiryOf, expiryState, expiryText, localToday } from "@/lib/forms/dates";
import {
  FILE_ACCEPT,
  FILES_BUCKET,
  MAX_FILE_BYTES,
  MAX_FILES_PER_FIELD,
  PHOTO_ACCEPT,
  PHOTO_TYPES,
  type AnswerValue,
  type Answers,
  type FieldDef,
  type FileAnswer,
  type FormContent,
  type FormContext,
  RATING_OPTIONS,
} from "@/lib/forms/types";

// THE sheet of every form (docs/base-formularios.md): it draws any design, to read or to fill in. Used by every master
// (The Team, My Home, Animals...) and by the preview of the designer. What can be saved is checked again on the server
// (lib/forms/answer-actions.ts): this screen only helps.

type Draft = Record<string, unknown>;

/** What the screen around a sheet can ask of it. */
export type SheetHandle = {
  /**
   * Saves what is being written, so one click can save and sign (the closing review of a Growth Plan; Irene, 08/12/2026:
   * "que guarde"). null = the sheet is not being written: nothing to save.
   */
  saveIfEditing: () => Promise<ActionResult | null>;
};

export type FormSheetProps = {
  kindKey: string;
  /** The record (the person, the educator of the home...). Missing in the preview of the designer. */
  recordId?: string;
  title: string;
  subtitle?: string;
  content: FormContent;
  answers: Answers;
  /** path -> link to see a file. */
  links: Record<string, string>;
  ctx: FormContext;
  serviceId: string;
  canEdit: boolean;
  /** Written by two people: only these sections open to write; the rest are read. Missing = all of them. */
  editSections?: string[];
  /** Questions inside those sections that stay read only while writing. */
  lockedFields?: string[];
  /** Save and Cancel at the bottom of the sheet, even with read only sections after the written ones (the plans). */
  saveAtEnd?: boolean;
  /** Following a link with changes not saved saves them first (the plans). Otherwise the sheet asks before leaving. */
  saveBeforeLeaving?: boolean;
  /** The plans: the day it was created, shown first in the "Dates" part (not a question). */
  created?: string;
  /** Something of the screen at the end of a section (the plan: its Medication forms inside "Medication"). */
  sectionExtras?: Record<string, React.ReactNode>;
  /**
   * Parts that must be read before signing: they start folded, with a mark, and have "I have read this part" at the end
   * (Irene, 22/12/2026). The screen keeps which ones were read.
   */
  mustRead?: { keys: string[]; read: string[]; onRead: (key: string, read: boolean) => void };
  /** `handle.saveIfEditing` also saves with `onSave` (when something changed): the parent signs what they wrote. */
  saveWithHandle?: boolean;
  /** Next to the title of a section that is the other person's, while writing. */
  lockedNote?: string;
  dateFormat: DateFormat;
  timeZone: string;
  /** The designer: fill it in to try it, nothing is saved or uploaded. */
  preview?: boolean;
  /** Open in edit mode (a record never saved, or the preview). */
  startEditing?: boolean;
  /** A line under the title: who last changed it, or that it is still empty. */
  note?: string;
  /** For the printed sheet: the service, and lines under the title (who it is about...). */
  serviceName?: string;
  printLines?: [string, string][];
  /**
   * No Print button of its own: the page already prints it, with others (the file of a person on The Team, where the
   * button at the top lets one choose what goes on paper; Irene, 05/12/2026).
   */
  noPrint?: boolean;
  /** Ids of the table rows that are new or changed: shown in yellow when the sheet is read (the plans of the child). */
  freshRows?: string[];
  /** The Save button (lists with approval: "Save and send for approval" or "Save and approve"). */
  saveLabel?: string;
  /** A line next to the Save button. */
  saveNote?: string;
  /** Above the sheet: the approval strip of a list with approval (components/forms/record-approval.tsx). */
  top?: React.ReactNode;
  /** While editing, just above Save and Cancel (e.g. the signature of the person who writes it). */
  beforeSave?: React.ReactNode;
  /** Inside the sheet, under its title: who it is about (Parent Requirements). */
  header?: React.ReactNode;
  /** Inside the sheet, at the end, when it is read: the signatures table. While editing, use beforeSave. */
  footer?: React.ReactNode;
  /** What the Edit button says ("Change it"). */
  editLabel?: string;
  /** Signatures for the printed sheet. */
  printSignatures?: PrintInput["signatures"];
  /** A new record of a list (an animal...): Save creates it for this person. */
  createFor?: string;
  /**
   * Something under the answer of a question, when the sheet is read (not edited): the Growth Plan puts "Add to my plan"
   * under an answer (question key -> what to show).
   */
  extras?: Record<string, React.ReactNode>;
  /**
   * Ratings to compare with, read only: the rating questions are then drawn as a table, "At the start" next to "Now" (the
   * closing review of a Growth Plan; Irene, 08/12/2026: "una columna no modificable… y una columna para poner lo nuevo").
   */
  compare?: Answers;
  handle?: React.Ref<SheetHandle>;
  /** After a save that worked (a window closes). */
  onSaved?: (message: string) => void;
  /** Cancel while editing (a window of a new record closes). */
  onCancel?: () => void;
  /**
   * The screen saves the answers itself, in its own table (Medication: the form, what is checked when the medicine
   * arrives, each dose). Save calls this instead of the records of the forms.
   */
  onSave?: (draft: Record<string, unknown>) => Promise<ActionResult>;
  /** Inside a window: the questions and the buttons only, without the frame and the header of a sheet. */
  bare?: boolean;
};

export function FormSheet(props: FormSheetProps) {
  const { content, answers, canEdit, preview } = props;
  // A preview with no roles given shows the sections of every role.
  const ctx =
    preview && !props.ctx.roles ? { roles: [...new Set(content.sections.flatMap((s) => s.roles ?? []))] } : props.ctx;
  const [editing, setEditing] = useState(Boolean(props.startEditing && (canEdit || preview)));
  const [draft, setDraft] = useState<Draft>(answers);
  const [notice, setNotice] = useState<string | null>(null);
  const [uploading, setUploading] = useState(0);
  // Photos uploaded in this edit: shown from the computer until the record is saved and read again.
  const [local, setLocal] = useState<Record<string, string>>({});
  const links = { ...props.links, ...local };
  const { pending, error, setError, run } = useAction();

  const values = editing ? draft : answers;
  const shown = visibleKeys(content, values as Answers, ctx);
  const sections = content.sections
    .filter((s) => sectionShows(s, ctx))
    .map((s) => ({ ...s, fields: s.fields.filter((f) => shown.has(f.key)) }))
    .filter((s) => s.fields.length > 0);

  // Written by two: Save goes at the end of the part of who writes, not under the other one's (Irene, 08/12/2026: "el save
  // está en la parte del coordinador… es confuso"). Otherwise, at the bottom of the sheet.
  const saveAfter = props.editSections && !props.saveAtEnd
    ? sections.reduce((last, s, i) => (props.editSections!.includes(s.key) ? i : last), -1)
    : -1;

  const dirty = editing && !preview && JSON.stringify(draft) !== JSON.stringify(answers);
  useUnsavedChanges(
    dirty,
    props.saveBeforeLeaving && props.onSave
      ? async () => {
          if (uploading > 0) {
            setError("Wait for the files to finish uploading.");
            return false;
          }
          const result = await props.onSave!(draft);
          if (result.error !== undefined) setError(result.error);
          return result.error === undefined;
        }
      : undefined,
  );

  const set = (key: string, value: unknown) => setDraft((d) => ({ ...d, [key]: value }));

  useImperativeHandle(props.handle, () => ({
    async saveIfEditing() {
      if (editing && props.onSave && props.saveWithHandle) {
        if (uploading > 0) return fail("Wait for the files to finish uploading.");
        return JSON.stringify(draft) === JSON.stringify(answers) ? null : props.onSave(draft);
      }
      if (!editing || !props.recordId || props.onSave) return null;
      if (uploading > 0) return fail("Wait for the files to finish uploading.");
      const result = await saveAnswers(props.kindKey, props.recordId, draft);
      if (result.error === undefined) setEditing(false);
      return result;
    },
  }));

  function save() {
    if (preview) {
      setNotice("This is a preview: nothing is saved.");
      return;
    }
    const recordId = props.recordId;
    const createFor = props.createFor;
    const own = props.onSave;
    if (!own && !recordId && !createFor) return;
    run(
      () =>
        own ? own(draft) : recordId ? saveAnswers(props.kindKey, recordId, draft) : createRecord(props.kindKey, createFor!, draft),
      (message) => {
        setNotice(message);
        setEditing(false);
        props.onSaved?.(message);
      },
    );
  }

  function cancel() {
    setDraft(answers);
    setError(null);
    setEditing(false);
    props.onCancel?.();
  }

  function print() {
    printDocument(
      printHtml({
        title: props.title,
        serviceName: props.serviceName,
        lines: [...(props.printLines ?? []), ["Printed", formatDate(new Date(), props.dateFormat, props.timeZone)]],
        content,
        answers: values as Answers,
        links,
        ctx,
        dateFormat: props.dateFormat,
        timeZone: props.timeZone,
        compare: props.compare,
        signatures: props.printSignatures,
      }),
    );
  }

  async function upload(field: FieldDef, files: FileList | null) {
    if (!files?.length) return;
    const current = Array.isArray(draft[field.key]) ? (draft[field.key] as FileAnswer[]) : [];
    if (current.length + files.length > MAX_FILES_PER_FIELD) {
      setError(`"${field.label}": at most ${MAX_FILES_PER_FIELD} files.`);
      return;
    }
    const photos = field.type === "photos";
    const notPhoto = photos ? [...files].find((f) => !PHOTO_TYPES.includes(f.type)) : undefined;
    if (notPhoto) {
      setError(`"${notPhoto.name}" is not a photo (JPEG, PNG or WebP).`);
      return;
    }
    const tooBig = [...files].find((f) => f.size > MAX_FILE_BYTES);
    if (tooBig) {
      setError(`"${tooBig.name}" is too big (at most ${MAX_FILE_BYTES / 1024 / 1024} MB).`);
      return;
    }
    setError(null);
    setUploading((n) => n + 1);
    const supabase = createClient();
    const added: FileAnswer[] = [];
    for (const file of files) {
      const name = file.name.replace(/[^A-Za-z0-9._-]+/g, "_").slice(-100) || "file";
      const path = `${props.serviceId}/${props.kindKey}/${crypto.randomUUID()}/${name}`;
      const { error: upError } = await supabase.storage
        .from(FILES_BUCKET)
        .upload(path, file, { contentType: file.type || undefined, upsert: false });
      if (upError) {
        setError(`"${file.name}" could not be uploaded: ${upError.message}`);
        break;
      }
      added.push({ path, name: file.name.slice(0, 200), size: file.size, type: file.type });
      if (photos) {
        const url = URL.createObjectURL(file);
        setLocal((l) => ({ ...l, [path]: url }));
      }
    }
    setUploading((n) => n - 1);
    if (added.length) setDraft((d) => ({ ...d, [field.key]: [...current, ...added] }));
  }

  const buttons = editing && (
    <div className="space-y-3 border-t border-nq-line px-6 py-4">
      {props.beforeSave}
      <FormError message={error} />
      <div className="flex flex-wrap items-center justify-end gap-2">
        {uploading > 0 && <span className="mr-auto text-xs text-nq-ink3">Uploading...</span>}
        {props.saveNote && <span className="text-xs text-nq-ink3">{props.saveNote}</span>}
        <Button type="button" variant="outline" disabled={pending} onClick={cancel}>
          Cancel
        </Button>
        <Button type="button" disabled={pending || uploading > 0} onClick={save}>
          {pending ? "Saving..." : (props.saveLabel ?? "Save")}
        </Button>
      </div>
    </div>
  );

  return (
    <div>
      <Notice message={notice} onClose={() => setNotice(null)} />
      {props.top}
      <div className={props.bare ? undefined : "overflow-hidden rounded-[14px] border border-nq-line bg-white"}>
        <div className={props.bare ? "hidden" : "flex items-start gap-3 border-b border-nq-line px-6 py-4"}>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-medium">{props.title}</h2>
            {props.subtitle && <p className="text-[13px] text-nq-ink2">{props.subtitle}</p>}
            {props.note && <p className="mt-0.5 text-xs text-nq-ink3">{props.note}</p>}
          </div>
          <div className="flex shrink-0 gap-2">
            {!editing && !props.noPrint && (
              <Button type="button" variant="outline" size="sm" onClick={print}>
                <Printer className="size-4" strokeWidth={1.75} /> Print / Download PDF
              </Button>
            )}
            {!editing && (canEdit || preview) && (
              <Button type="button" size="sm" onClick={() => setEditing(true)}>
                <Pencil className="size-4" strokeWidth={1.75} /> {props.editLabel ?? "Edit"}
              </Button>
            )}
          </div>
        </div>

        {props.header}

        {sections.length === 0 && !props.bare && <p className="px-6 py-5 text-sm text-nq-ink3">This form has no questions for this person.</p>}

        {sections.map((section, index) => {
          const writes = !props.editSections || props.editSections.includes(section.key);
          const compared = props.compare ? section.fields.filter((f) => f.type === "rating") : [];
          // Every piece of data has its box, headed by the question, like the tables: on every sheet, never one loose
          // (Irene, 22/12/2026). Tables draw their own; an info text is not data.
          const box = (f: FieldDef, node: React.ReactNode) =>
            f.type === "table" || f.type === "info" ? (
              node
            ) : (
              <TableGroup key={f.key} title={f.type === "agree" ? "" : f.label} required={f.required} half={!wide(f)}>
                <div className="px-1 [&>div>label:first-child]:sr-only">{node}</div>
              </TableGroup>
            );
          const cells = section.fields.map((field) =>
                  compared.includes(field) ? (
                    // One table for all the ratings of the section, where the first one is.
                    field === compared[0] ? (
                      <TableGroup key={field.key} title="">
                        <RatingTable
                          fields={compared}
                          before={props.compare!}
                          values={(editing && writes ? draft : answers) as Draft}
                          onChange={editing && writes ? set : undefined}
                        />
                      </TableGroup>
                    ) : null
                  ) : editing && writes && !props.lockedFields?.includes(field.key) ? (
                    box(field, <FieldInput
                      key={field.key}
                      field={field}
                      value={draft[field.key]}
                      onChange={(v) => set(field.key, v)}
                      onUpload={(files) => upload(field, files)}
                      uploadsOff={Boolean(preview)}
                      links={links}
                    />)
                  ) : (
                    box(field, <FieldView
                      fresh={props.freshRows}
                      key={field.key}
                      field={field}
                      value={answers[field.key]}
                      links={links}
                      dateFormat={props.dateFormat}
                      timeZone={props.timeZone}
                      extra={props.extras?.[field.key]}
                    />)
                  ),
          );
          return (
            <SheetSection
              key={section.key}
              id={`section-${section.key}`}
              rememberAs={`sheet:${props.kindKey}:${section.key}`}
              number={index + 1}
              title={section.title}
              note={editing && !writes ? props.lockedNote : undefined}
              toRead={
                props.mustRead?.keys.includes(section.key)
                  ? { done: props.mustRead.read.includes(section.key), set: (on) => props.mustRead!.onRead(section.key, on) }
                  : undefined
              }
            >
              {section.key === DATES_SECTION && props.created && (
                <TableGroup title="Created" half>
                  <div className="px-1">{props.created}</div>
                </TableGroup>
              )}
              {cells}
              {index === saveAfter && buttons}
              {props.sectionExtras?.[section.key] && <div className="min-w-0 sm:col-span-2">{props.sectionExtras[section.key]}</div>}
            </SheetSection>
          );
        })}

        {saveAfter === -1 && buttons}
        {!editing && props.footer}
      </div>
    </div>
  );
}

const wide = (field: FieldDef) =>
  field.type === "long_text" || field.type === "table" || field.type === "address" || field.type === "files" || field.type === "photos" ||
  field.type === "info" ||
  field.type === "choices" || (field.type === "choice" && (field.options?.length ?? 0) > 3);

function Label({ field, htmlFor }: { field: FieldDef; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="nq-label">
      {field.label}
      {field.required && <span className="text-nq-bad"> *</span>}
    </label>
  );
}

function FieldView({
  field,
  value,
  links,
  dateFormat,
  timeZone,
  extra,
  fresh,
}: {
  fresh?: string[];
  field: FieldDef;
  value: AnswerValue | undefined;
  links: Record<string, string>;
  dateFormat: DateFormat;
  timeZone: string;
  extra?: React.ReactNode;
}) {
  if (field.type === "info") {
    return <p className="whitespace-pre-line text-[13px] text-nq-ink2 sm:col-span-2">{field.label}</p>;
  }
  if (field.type === "agree") {
    const on = value === "yes";
    return (
      <p className="flex items-start gap-2.5 text-sm sm:col-span-2">
        <span
          className={cn(
            "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border text-[11px]",
            on ? "border-nq-acc bg-nq-acc text-white" : "border-nq-line2",
          )}
        >
          {on ? "✓" : ""}
        </span>
        <span className={on ? "" : "text-nq-ink3"}>{field.label}</span>
      </p>
    );
  }
  if (field.type === "table" && field.table) {
    return (
      <TableGroup title={field.label} required={field.required}>
        <TableView
          table={field.table}
          label={field.label}
          value={value}
          dateFormat={dateFormat}
          timeZone={timeZone}
          fresh={fresh ? new Set(fresh) : undefined}
        />
        {extra}
      </TableGroup>
    );
  }
  let shown: React.ReactNode = answerText(field, value) || <span className="text-nq-ink3">—</span>;
  if (field.type === "date" && typeof value === "string" && value) {
    shown = formatDate(value, dateFormat, timeZone);
    // A date that expires (lib/forms/dates.ts): when, and orange or red as it comes near or passes.
    const expiry = expiryOf(field, value);
    if (expiry) {
      const st = expiryState(expiry, localToday());
      shown = (
        <>
          {shown}
          {field.expires?.after && <span className="text-nq-ink3"> · expires {formatDate(expiry, dateFormat, timeZone)}</span>}
          {st.state !== "ok" && (
            <span className={cn("ml-1.5 text-[13px] font-medium", st.state === "expired" ? "text-nq-bad" : "text-nq-warn")}>
              {expiryText(st)}
            </span>
          )}
        </>
      );
    }
  }
  if (field.type === "photos" && Array.isArray(value) && value.length) {
    shown = <PhotoRow files={value as FileAnswer[]} links={links} />;
  }
  if (field.type === "files" && Array.isArray(value) && value.length) {
    shown = (
      <ul className="space-y-1">
        {(value as FileAnswer[]).map((f) => (
          <li key={f.path} className="flex items-center gap-1.5">
            <FileText className="size-4 shrink-0 text-nq-ink3" strokeWidth={1.75} />
            {links[f.path] ? (
              <a href={links[f.path]} target="_blank" rel="noreferrer" className="text-nq-acc hover:underline">
                {f.name}
              </a>
            ) : (
              f.name
            )}
          </li>
        ))}
      </ul>
    );
  }
  return (
    <div className={cn("min-w-0", wide(field) && "sm:col-span-2")}>
      <Label field={field} />
      <div className={cn("mt-1 break-words", field.type === "long_text" && "whitespace-pre-line")}>{shown}</div>
      {extra}
    </div>
  );
}

const pillClass = (on: boolean) =>
  cn(
    "rounded-full border-[1.5px] px-3 py-1 text-[13px] transition-colors",
    on ? "border-nq-area bg-nq-area text-white" : "border-nq-line2 bg-white text-nq-ink hover:bg-nq-hover",
  );

/** Pills to choose one. */
function OnePills({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { key: string; label: string }[];
  value: unknown;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.key}
          type="button"
          role="radio"
          aria-checked={value === o.key}
          className={pillClass(value === o.key)}
          // Click again to leave it unanswered.
          onClick={() => onChange(value === o.key ? "" : o.key)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Ratings against how they were before: what was is only read; what is now is read or chosen. */
function RatingTable({
  fields,
  before,
  values,
  onChange,
}: {
  fields: FieldDef[];
  before: Answers;
  values: Draft;
  onChange?: (key: string, value: string) => void;
}) {
  const named = (value: unknown) => RATING_OPTIONS.find((o) => o.key === value)?.label;
  return (
    <div className="overflow-x-auto sm:col-span-2">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-nq-line text-left text-[13px] text-nq-ink3">
            <th className="py-1.5 pr-3 font-normal">Area</th>
            <th className="w-48 bg-nq-page px-3 py-1.5 font-normal">At the start of the plan</th>
            <th className="w-[22rem] px-3 py-1.5 font-normal">Now</th>
          </tr>
        </thead>
        <tbody>
          {fields.map((field) => (
            <tr key={field.key} className="border-b border-nq-line last:border-0">
              <th scope="row" className="py-2 pr-3 text-left font-normal">
                {field.label}
                {field.required && onChange && <span className="text-nq-bad"> *</span>}
              </th>
              <td className="bg-nq-page px-3 py-2 text-nq-ink2">{named(before[field.key]) ?? "Not rated"}</td>
              <td className="px-3 py-2">
                {onChange ? (
                  <OnePills
                    label={field.label}
                    options={RATING_OPTIONS}
                    value={values[field.key]}
                    onChange={(v) => onChange(field.key, v)}
                  />
                ) : (
                  (named(values[field.key]) ?? <span className="text-nq-ink3">—</span>)
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** One question to answer (also used outside a sheet: "This week" of the Weekly Menu). */
export function FieldInput({
  field,
  value,
  onChange,
  onUpload,
  uploadsOff,
  links,
}: {
  field: FieldDef;
  value: unknown;
  onChange: (value: unknown) => void;
  onUpload: (files: FileList | null) => void;
  uploadsOff: boolean;
  links: Record<string, string>;
}) {
  const id = `q-${field.key}`;
  const text = typeof value === "string" || typeof value === "number" ? String(value) : "";
  let control: React.ReactNode;

  switch (field.type) {
    case "info":
      return <p className="whitespace-pre-line rounded-lg bg-nq-page px-3 py-2 text-[13px] text-nq-ink2 sm:col-span-2">{field.label}</p>;
    case "agree":
      // The sentence is the question: one box to tick, the whole width.
      return (
        <label className="flex cursor-pointer items-start gap-2.5 text-sm sm:col-span-2">
          <input
            id={id}
            type="checkbox"
            checked={value === "yes"}
            onChange={(e) => onChange(e.target.checked ? "yes" : "")}
            className="mt-0.5 size-4 shrink-0 cursor-pointer accent-nq-acc"
          />
          <span>
            {field.label}
            {field.required && <span className="text-nq-bad"> *</span>}
            {field.help && <span className="block text-xs text-nq-ink3">{field.help}</span>}
          </span>
        </label>
      );
    case "long_text":
      control = <textarea id={id} value={text} onChange={(e) => onChange(e.target.value)} className={textareaClass} />;
      break;
    case "yes_no":
    case "rating":
    case "choice": {
      const options =
        field.type === "yes_no" ? [{ key: "yes", label: "Yes" }, { key: "no", label: "No" }] : field.type === "rating" ? RATING_OPTIONS : field.options ?? [];
      control = <OnePills label={field.label} options={options} value={value} onChange={onChange} />;
      break;
    }
    case "choices": {
      const picked = Array.isArray(value) ? (value as string[]) : [];
      control = (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={field.label}>
          {(field.options ?? []).map((o) => {
            const on = picked.includes(o.key);
            return (
              <button
                key={o.key}
                type="button"
                role="checkbox"
                aria-checked={on}
                className={pillClass(on)}
                onClick={() => onChange(on ? picked.filter((k) => k !== o.key) : [...picked, o.key])}
              >
                {o.label}
              </button>
            );
          })}
        </div>
      );
      break;
    }
    case "times": {
      const list = Array.isArray(value) ? (value as string[]) : [];
      const shown = list.length ? list : [""];
      control = (
        <div className="space-y-1.5">
          {shown.map((t, i) => (
            <div key={i} className="flex items-center gap-1.5">
              <Input
                id={i === 0 ? id : undefined}
                type="time"
                aria-label={`${field.label}, time ${i + 1}`}
                value={t}
                onChange={(e) => onChange(shown.map((x, j) => (j === i ? e.target.value : x)))}
                className="w-32 bg-white"
              />
              {shown.length > 1 && (
                <button
                  type="button"
                  aria-label={`Remove time ${i + 1}`}
                  onClick={() => onChange(shown.filter((_, j) => j !== i))}
                  className="rounded p-0.5 text-nq-ink3 hover:bg-nq-hover hover:text-nq-ink2"
                >
                  <X className="size-4" strokeWidth={1.75} />
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            onClick={() => onChange([...shown, ""])}
            className="inline-flex items-center gap-1 rounded-md border border-dashed border-nq-line2 px-2.5 py-1 text-[13px] text-nq-ink2 hover:bg-nq-hover"
          >
            <Plus className="size-3.5" strokeWidth={1.75} /> Add a time
          </button>
        </div>
      );
      break;
    }
    case "table":
      if (!field.table) return null;
      return (
        <TableGroup title={field.label} required={field.required}>
          <TableInput table={field.table} label={field.label} value={value} onChange={onChange} />
          {field.help && <p className="mt-1.5 text-xs text-nq-ink3">{field.help}</p>}
        </TableGroup>
      );
    case "address": {
      const a = typeof value === "object" && value !== null && !Array.isArray(value) ? (value as AddressValue) : emptyAddress;
      control = <AddressFields idPrefix={id} value={{ ...emptyAddress, ...a }} onChange={onChange} />;
      break;
    }
    case "photos": {
      const files = Array.isArray(value) ? (value as FileAnswer[]) : [];
      control = (
        <div className="space-y-1.5">
          <PhotoRow files={files} links={links} onRemove={(path) => onChange(files.filter((x) => x.path !== path))} />
          <label
            className={cn(
              "inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-dashed border-nq-line2 px-3 py-1.5 text-[13px] text-nq-ink2 hover:bg-nq-hover",
              uploadsOff && "pointer-events-none opacity-60",
            )}
          >
            <Camera className="size-4" strokeWidth={1.75} />
            {uploadsOff ? "Add photos (not in the preview)" : "Add photos"}
            <input
              id={id}
              type="file"
              multiple
              accept={PHOTO_ACCEPT}
              disabled={uploadsOff}
              className="sr-only"
              onChange={(e) => {
                onUpload(e.target.files);
                e.target.value = "";
              }}
            />
          </label>
          <p className="text-xs text-nq-ink3">JPEG, PNG or WebP, up to {MAX_FILE_BYTES / 1024 / 1024} MB each.</p>
        </div>
      );
      break;
    }
    case "files": {
      const files = Array.isArray(value) ? (value as FileAnswer[]) : [];
      control = (
        <div className="space-y-1.5">
          {files.map((f) => (
            <div key={f.path} className="flex items-center gap-1.5 text-[13px]">
              <FileText className="size-4 shrink-0 text-nq-ink3" strokeWidth={1.75} />
              <span className="min-w-0 flex-1 truncate">{f.name}</span>
              <button
                type="button"
                aria-label={`Remove ${f.name}`}
                onClick={() => onChange(files.filter((x) => x.path !== f.path))}
                className="rounded p-0.5 text-nq-ink3 hover:bg-nq-hover hover:text-nq-ink2"
              >
                <X className="size-4" strokeWidth={1.75} />
              </button>
            </div>
          ))}
          <label
            className={cn(
              "inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-dashed border-nq-line2 px-3 py-1.5 text-[13px] text-nq-ink2 hover:bg-nq-hover",
              uploadsOff && "pointer-events-none opacity-60",
            )}
          >
            <Paperclip className="size-4" strokeWidth={1.75} />
            {uploadsOff ? "Upload files (not in the preview)" : "Upload files"}
            <input
              id={id}
              type="file"
              multiple
              accept={FILE_ACCEPT}
              disabled={uploadsOff}
              className="sr-only"
              onChange={(e) => {
                onUpload(e.target.files);
                e.target.value = "";
              }}
            />
          </label>
          <p className="text-xs text-nq-ink3">PDF or image, up to {MAX_FILE_BYTES / 1024 / 1024} MB each.</p>
        </div>
      );
      break;
    }
    default: {
      const type = { number: "number", date: "date", phone: "tel", email: "email" }[field.type as string] ?? "text";
      control = (
        <Input
          id={id}
          type={type}
          value={text}
          inputMode={field.type === "number" ? "decimal" : undefined}
          onChange={(e) => onChange(e.target.value)}
          className="bg-white"
        />
      );
    }
  }

  return (
    <div className={cn("min-w-0 space-y-1.5", wide(field) && "sm:col-span-2")}>
      <Label field={field} htmlFor={field.type === "yes_no" || field.type === "rating" || field.type === "choice" || field.type === "choices" ? undefined : id} />
      {control}
      {field.help && <p className="text-xs text-nq-ink3">{field.help}</p>}
      {field.expires?.after && <p className="text-xs text-nq-ink3">Expires {expiryAfterText(field.expires)} after this date.</p>}
    </div>
  );
}


/** The photos of a question, as pictures (a click opens the photo). With onRemove, each one has a cross. */
function PhotoRow({
  files,
  links,
  onRemove,
}: {
  files: FileAnswer[];
  links: Record<string, string>;
  onRemove?: (path: string) => void;
}) {
  if (files.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2.5">
      {files.map((f) => {
        const src = links[f.path];
        const picture = src ? (
          // eslint-disable-next-line @next/next/no-img-element -- a private photo behind a link that expires
          <img src={src} alt={f.name} className="size-24 rounded-lg border border-nq-line object-cover" />
        ) : (
          <span className="flex size-24 items-center justify-center rounded-lg border border-nq-line bg-nq-page px-1 text-center text-[11px] text-nq-ink3">
            {f.name}
          </span>
        );
        return (
          <span key={f.path} className="relative">
            {src && !onRemove ? (
              <a href={src} target="_blank" rel="noreferrer" title={f.name}>
                {picture}
              </a>
            ) : (
              picture
            )}
            {onRemove && (
              <button
                type="button"
                aria-label={`Remove ${f.name}`}
                onClick={() => onRemove(f.path)}
                className="absolute -right-1.5 -top-1.5 rounded-full border border-nq-line bg-white p-0.5 text-nq-ink3 shadow-sm hover:text-nq-ink2"
              >
                <X className="size-3.5" strokeWidth={2} />
              </button>
            )}
          </span>
        );
      })}
    </div>
  );
}

/** A part of the sheet: it folds (Irene, 22/12/2026), and stays as it was left. */
function SheetSection({
  id,
  rememberAs,
  number,
  title,
  note,
  toRead,
  children,
}: {
  id: string;
  rememberAs: string;
  number: number;
  title: string;
  note?: string;
  toRead?: { done: boolean; set: (read: boolean) => void };
  children: React.ReactNode;
}) {
  // A part to read starts folded every time until it is read.
  const [open, setOpen] = useFold(toRead ? undefined : rememberAs, !toRead);
  return (
    <section id={id} className="m-3 scroll-mt-4 break-inside-avoid-page overflow-hidden rounded-xl border border-nq-line2 shadow-sm">
      <h3 className="bg-nq-area text-base font-semibold text-white">
        <FoldToggle open={open} onToggle={() => setOpen(!open)} className="w-full gap-2.5 px-4 py-3">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-white text-sm text-nq-area">{number}</span>
          <span>
            {title}
            {note && <span className="text-[13px] font-normal text-white/80"> · {note}</span>}
          </span>
          {toRead && (
            <span className={cn("ml-auto shrink-0 rounded-full", toRead.done ? "bg-nq-okbg px-2.5 py-0.5 text-xs text-nq-ok" : "bg-white px-3.5 py-1 text-sm font-semibold text-nq-area")}>
              {toRead.done ? "Read ✓" : "Open, read and tick the box"}
            </span>
          )}
        </FoldToggle>
      </h3>
      <FoldBody open={open} className="grid gap-x-6 gap-y-4 px-6 py-4 sm:grid-cols-2 [&[hidden]]:hidden">
        {children}
        {toRead && (
          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-nq-acc/40 bg-nq-accbg px-4 py-3 text-sm text-nq-ink sm:col-span-2">
            <input
              type="checkbox"
              checked={toRead.done}
              onChange={(e) => {
                toRead.set(e.target.checked);
                if (e.target.checked) setOpen(false);
              }}
              className="size-4 cursor-pointer accent-nq-acc"
            />
            I have read this part
          </label>
        )}
      </FoldBody>
    </section>
  );
}
