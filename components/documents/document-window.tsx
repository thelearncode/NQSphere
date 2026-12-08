"use client";

import { Button } from "@/components/ui/button";
import { Modal } from "@/components/app-shell/modal";
import { formatDate, formatDateTime } from "@/lib/date-format";
import { daysBetween, expiryText, type TeamDocument } from "@/lib/documents/types";
import type { DocRule } from "@/lib/documents/view";
import type { Dates } from "@/components/documents/upload-window";
import { FilePreview } from "@/components/documents/file-preview";

/** What the window shows: one upload of one person, and what can be done with it. */
export type ViewItem = {
  doc: TeamDocument;
  personName: string;
  rule: DocRule;
  /** "Waiting to be checked" instead of the expiry, for an upload nobody has checked yet. */
  waiting?: boolean;
};

/**
 * See a document: the file on the left and what it says on the right, the same layout as checking and uploading
 * (Irene, 05/12/2026: "si le doy a uno verde debería ver el documento… navegar a la educadora es una pérdida de
 * tiempo"). From here: Correct details, or upload the new one.
 */
export function DocumentWindow({
  item,
  links,
  dates,
  onClose,
  onCorrect,
  onUpload,
}: {
  item: ViewItem | null;
  links: Record<string, string>;
  dates: Dates;
  onClose: () => void;
  /** Absent = not offered. */
  onCorrect?: (item: ViewItem) => void;
  onUpload?: (item: ViewItem) => void;
}) {
  const fmt = (d: string) => formatDate(d, dates.dateFormat, dates.timeZone);
  const doc = item?.doc;
  const exp = doc?.expiresOn ?? null;
  const days = exp ? daysBetween(dates.today, exp) : null;
  const training = item?.rule.area === "training";
  const warnDays = item?.rule.warnDays ?? 30;
  const status = !doc
    ? ""
    : item?.waiting
      ? "Waiting to be checked"
      : exp && days !== null && days < 0
        ? `Expired ${fmt(exp)}`
        : exp && days !== null
          ? `Valid until ${fmt(exp)}${days <= warnDays ? ` · ${days === 0 ? "expires today" : `expires in ${days} day${days === 1 ? "" : "s"}`}` : ""}`
          : "Valid";

  return (
    <Modal open={item !== null} onClose={onClose} title={item ? `${item.rule.name} · ${item.personName}` : ""} wide>
      {item && doc && (
        <div className="grid gap-6 md:grid-cols-[1.15fr_1fr]">
          <FilePreview files={doc.files.map((f) => ({ key: f.path, name: f.name, type: f.type, url: links[f.path] }))} />
          <div className="space-y-4">
            <div>
              <p className="text-[15px] font-medium">{status}</p>
              {item.rule.typeId && (
                <p className="text-xs text-nq-ink3">
                  {training ? "Valid for" : "Expiry"}: {expiryText(item.rule, item.rule.area)}
                </p>
              )}
            </div>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[13px]">
              {doc.number && (
                <>
                  <dt className="text-nq-ink2">Number</dt>
                  <dd>{doc.number}</dd>
                </>
              )}
              <dt className="text-nq-ink2">{training ? "Done on" : "Issued on"}</dt>
              <dd>{doc.issuedOn ? fmt(doc.issuedOn) : "—"}</dd>
              <dt className="text-nq-ink2">{training ? "Valid until" : "Expires on"}</dt>
              <dd>{exp ? fmt(exp) : "—"}</dd>
              {doc.provider && (
                <>
                  <dt className="text-nq-ink2">Provider</dt>
                  <dd>{doc.provider}</dd>
                </>
              )}
              <dt className="text-nq-ink2">Uploaded</dt>
              <dd>
                {doc.uploadedByName || "—"} · {formatDateTime(doc.createdAt, dates.dateFormat, dates.timeZone)}
              </dd>
              {doc.checkedAt && (
                <>
                  <dt className="text-nq-ink2">Checked</dt>
                  <dd>
                    {doc.checkedByName || "—"} · {formatDateTime(doc.checkedAt, dates.dateFormat, dates.timeZone)}
                  </dd>
                </>
              )}
            </dl>
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={onClose}>
                Close
              </Button>
              {onCorrect && (
                <Button type="button" variant="outline" onClick={() => onCorrect(item)}>
                  Correct details
                </Button>
              )}
              {onUpload && (
                <Button type="button" onClick={() => onUpload(item)}>
                  {days !== null && days <= warnDays ? "Upload the new one" : "Replace"}
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
