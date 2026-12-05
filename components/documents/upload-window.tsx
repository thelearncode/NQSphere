"use client";

import { useEffect, useRef, useState } from "react";
import { FileText, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/app-shell/modal";
import { Field, FormError } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { createClient } from "@/lib/supabase/client";
import { formatDate, type DateFormat } from "@/lib/date-format";
import { FILE_ACCEPT, FILES_BUCKET, MAX_FILE_BYTES, MAX_FILES_PER_FIELD, type FileAnswer } from "@/lib/forms/types";
import { expiryFrom, expiryText, NAME_MAX, NUMBER_MAX, type TeamDocument } from "@/lib/documents/types";
import { correctDocument, uploadDocument } from "@/lib/documents/actions";
import type { DocRule } from "@/lib/documents/view";
import { FilePreview } from "@/components/documents/file-preview";

export type Dates = { dateFormat: DateFormat; timeZone: string; today: string };

/**
 * Upload a document: the file(s), the dates its rule asks for and the number. For herself it waits to be checked; for
 * somebody else (who can check her documents) it counts as checked by who uploads it (Irene, 05/12/2026).
 * The files go straight from the browser to the private bucket (like the sheet of the forms), in
 * <service>/documents/<random>/<name>; the server checks them again before saving.
 * With `correct`, the same window corrects the details of a confirmed document, with the same files (Irene,
 * 05/12/2026: "Correct details"; for herself it is checked again).
 */
export function UploadWindow({
  open,
  onClose,
  onDone,
  rule,
  personId,
  personName,
  forMe,
  serviceId,
  dates,
  correct = null,
  links = {},
}: {
  open: boolean;
  onClose: () => void;
  onDone: (message: string) => void;
  /** null = an other document: the person writes what it is. */
  rule: DocRule | null;
  personId: string;
  personName: string;
  forMe: boolean;
  serviceId: string;
  dates: Dates;
  /** The confirmed document whose details are corrected (its files stay). */
  correct?: TeamDocument | null;
  /** Signed links of files already saved (to show the file of `correct`). */
  links?: Record<string, string>;
}) {
  const title = correct ? `Correct details · ${rule?.name ?? ""}` : rule ? rule.name : "Upload another document";
  return (
    <Modal open={open} onClose={onClose} title={title} wide>
      <UploadForm
        rule={rule}
        personId={personId}
        personName={personName}
        forMe={forMe}
        serviceId={serviceId}
        dates={dates}
        correct={correct}
        links={links}
        onCancel={onClose}
        onDone={onDone}
      />
    </Modal>
  );
}

function UploadForm({
  rule,
  personId,
  personName,
  forMe,
  serviceId,
  dates,
  correct,
  links,
  onCancel,
  onDone,
}: {
  rule: DocRule | null;
  personId: string;
  personName: string;
  forMe: boolean;
  serviceId: string;
  dates: Dates;
  correct: TeamDocument | null;
  links: Record<string, string>;
  onCancel: () => void;
  onDone: (message: string) => void;
}) {
  const { pending, error, setError, run } = useAction();
  // An other document sent back keeps its name when it is uploaded again.
  const [name, setName] = useState(rule && !rule.typeId ? rule.name : "");
  const [number, setNumber] = useState(correct?.number ?? "");
  const [issuedOn, setIssuedOn] = useState(correct?.issuedOn ?? "");
  const [expiresOn, setExpiresOn] = useState(correct?.expiresOn ?? "");
  const [files, setFiles] = useState<FileAnswer[]>(correct?.files ?? []);
  const [uploading, setUploading] = useState(false);
  // What was just chosen is shown from the computer itself (Irene, 05/12/2026: the file beside, while typing the dates).
  const [local, setLocal] = useState<Record<string, string>>({});
  const made = useRef<string[]>([]);
  useEffect(() => () => made.current.forEach((u) => URL.revokeObjectURL(u)), []);

  const expiry = rule?.expiry ?? "none";
  const askNumber = rule ? rule.askNumber : true;
  const typed = Boolean(rule?.typeId);
  const worked =
    expiry === "period" && issuedOn && rule?.periodValue && rule.periodUnit
      ? expiryFrom(issuedOn, rule.periodValue, rule.periodUnit)
      : null;

  async function addFiles(list: FileList | null) {
    if (!list?.length) return;
    if (files.length + list.length > MAX_FILES_PER_FIELD) return setError(`At most ${MAX_FILES_PER_FIELD} files.`);
    const tooBig = [...list].find((f) => f.size > MAX_FILE_BYTES);
    if (tooBig) return setError(`"${tooBig.name}" is too big (at most ${MAX_FILE_BYTES / 1024 / 1024} MB).`);
    setError(null);
    setUploading(true);
    const supabase = createClient();
    const added: FileAnswer[] = [];
    for (const file of list) {
      const safe = file.name.replace(/[^A-Za-z0-9._-]+/g, "_").slice(-100) || "file";
      const path = `${serviceId}/documents/${crypto.randomUUID()}/${safe}`;
      const { error: upError } = await supabase.storage
        .from(FILES_BUCKET)
        .upload(path, file, { contentType: file.type || undefined, upsert: false });
      if (upError) {
        setError(`"${file.name}" could not be uploaded: ${upError.message}`);
        break;
      }
      added.push({ path, name: file.name.slice(0, 200), size: file.size, type: file.type });
      const url = URL.createObjectURL(file);
      made.current.push(url);
      setLocal((m) => ({ ...m, [path]: url }));
    }
    setUploading(false);
    setFiles((f) => [...f, ...added]);
  }

  function send() {
    const details = { name: typed ? "" : name, number, issuedOn, expiresOn: expiry === "period" ? "" : expiresOn };
    if (correct) return run(() => correctDocument(correct.id, details), onDone);
    run(
      () =>
        uploadDocument({
          personId,
          typeId: rule?.typeId ?? null,
          name: typed ? "" : name,
          number,
          issuedOn,
          expiresOn: expiry === "period" ? "" : expiresOn,
          files,
        }),
      onDone,
    );
  }

  return (
    <div className="grid gap-6 md:grid-cols-[1.15fr_1fr]">
      <FilePreview
        files={files.map((f) => ({ key: f.path, name: f.name, type: f.type, url: local[f.path] ?? links[f.path] }))}
        empty="Choose the file: it shows here, so you can copy the dates from it."
      />
    <div className="space-y-4">
      {!forMe && <p className="text-[13px] text-nq-ink2">For {personName}.</p>}
      {rule?.help && !correct && <p className="whitespace-pre-line text-[13px] text-nq-ink2">{rule.help}</p>}
      {!rule?.typeId && (
        <Field label="What is it?" htmlFor="doc-name" hint="For example: Child protection course certificate.">
          <Input id="doc-name" value={name} maxLength={NAME_MAX} onChange={(e) => setName(e.target.value)} />
        </Field>
      )}

      {correct ? (
        <div>
          <p className="text-[13px] text-nq-ink2">The file stays the same. Correct what is wrong below.</p>
          {files.map((f) => (
            <div key={f.path} className="mt-2 flex items-center gap-2 rounded-lg border border-nq-line px-3 py-2 text-[13px]">
              <FileText className="size-4 shrink-0 text-nq-ink3" strokeWidth={1.75} />
              <span className="min-w-0 flex-1 truncate">{f.name}</span>
            </div>
          ))}
        </div>
      ) : (
      <div>
        <label className="flex cursor-pointer flex-col items-center gap-1 rounded-xl border-[1.5px] border-dashed border-nq-line2 px-4 py-4 text-center text-[13px] text-nq-ink2 hover:bg-nq-page">
          <Upload className="size-5" strokeWidth={1.75} />
          <span>{uploading ? "Uploading..." : "Choose the file. You can add more than one (the front and the back)."}</span>
          <span className="text-xs text-nq-ink3">PDF or image, up to {MAX_FILE_BYTES / 1024 / 1024} MB each</span>
          <input
            type="file"
            className="sr-only"
            multiple
            accept={FILE_ACCEPT}
            disabled={uploading || pending}
            onChange={(e) => {
              void addFiles(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
        {files.map((f) => (
          <div key={f.path} className="mt-2 flex items-center gap-2 rounded-lg border border-nq-line px-3 py-2 text-[13px]">
            <FileText className="size-4 shrink-0 text-nq-ink3" strokeWidth={1.75} />
            <span className="min-w-0 flex-1 truncate">{f.name}</span>
            <button
              type="button"
              aria-label={`Remove ${f.name}`}
              onClick={() => setFiles((list) => list.filter((x) => x.path !== f.path))}
              className="rounded p-0.5 text-nq-ink3 hover:bg-nq-hover"
            >
              <X className="size-4" strokeWidth={1.75} />
            </button>
          </div>
        ))}
      </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Field label={expiry === "period" ? "Issued on *" : "Issued on"} htmlFor="doc-issued">
          <Input id="doc-issued" type="date" max={dates.today} value={issuedOn} onChange={(e) => setIssuedOn(e.target.value)} />
        </Field>
        {expiry === "period" ? (
          <div className="space-y-1.5">
            <p className="text-[13px] text-nq-ink2">Expires on</p>
            <p className="pt-2 text-sm">
              {worked ? formatDate(worked, dates.dateFormat, dates.timeZone) : "—"}
              <span className="block text-xs text-nq-ink3">{rule ? expiryText(rule) : ""}</span>
            </p>
          </div>
        ) : (
          <Field
            label={expiry === "written" ? "Expires on *" : "Expires on"}
            htmlFor="doc-expires"
            hint={expiry === "none" ? "Only if it has one." : undefined}
          >
            <Input id="doc-expires" type="date" value={expiresOn} onChange={(e) => setExpiresOn(e.target.value)} />
          </Field>
        )}
      </div>
      {askNumber && (
        <Field label="Number" htmlFor="doc-number" hint={typed ? undefined : "If it has one."}>
          <Input id="doc-number" value={number} maxLength={NUMBER_MAX} onChange={(e) => setNumber(e.target.value)} />
        </Field>
      )}

      <p className="rounded-lg bg-nq-page px-3 py-2 text-xs text-nq-ink2">
        {forMe
          ? correct
            ? "The correction will be checked. Until then, the details you have now still count."
            : "It will be checked. Until then, your current one still counts."
          : correct
            ? "It counts as checked by you: the new details are valid at once. What it said before stays in the history."
            : "It counts as checked by you: it is valid at once."}
      </p>
      <FormError message={error} />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button type="button" onClick={send} disabled={pending || uploading || files.length === 0}>
          {pending ? "Saving..." : correct ? (forMe ? "Send the correction" : "Save the correction") : forMe ? "Send" : "Save"}
        </Button>
      </div>
    </div>
    </div>
  );
}
