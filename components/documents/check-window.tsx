"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/app-shell/modal";
import { Field, FormError, textareaClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { formatDate, formatDateTime } from "@/lib/date-format";
import { COMMENT_MAX, expiryFrom, expiryText, isCorrection, NUMBER_MAX, type TeamDocument } from "@/lib/documents/types";
import { checkDocument } from "@/lib/documents/actions";
import type { DocRule } from "@/lib/documents/view";
import type { Dates } from "@/components/documents/upload-window";
import { FilePreview } from "@/components/documents/file-preview";

/** What the check window needs: the upload, its person, its rule and the one it replaces. */
export type CheckItem = {
  doc: TeamDocument;
  personName: string;
  personRoles: string;
  rule: DocRule;
  /** The confirmed one it replaces, if any. */
  before: TeamDocument | null;
};

/**
 * Check a document (Irene, 04/12/2026: what is uploaded has to be confirmed). The file on the left; on the right the
 * number and the dates, that can be corrected, and Confirm or Send back (with why: the person reads it).
 */
export function CheckWindow({
  item,
  links,
  dates,
  onClose,
  onDone,
}: {
  item: CheckItem | null;
  links: Record<string, string>;
  dates: Dates;
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  return (
    <Modal
      open={item !== null}
      onClose={onClose}
      title={item?.rule.area === "training" ? "Check a certificate" : "Check a document"}
      wide
    >
      {item && <CheckForm item={item} links={links} dates={dates} onDone={onDone} />}
    </Modal>
  );
}

function CheckForm({
  item,
  links,
  dates,
  onDone,
}: {
  item: CheckItem;
  links: Record<string, string>;
  dates: Dates;
  onDone: (message: string) => void;
}) {
  const { doc, rule } = item;
  const { pending, error, run } = useAction();
  const training = rule.area === "training";
  const [number, setNumber] = useState(doc.number ?? "");
  const [issuedOn, setIssuedOn] = useState(doc.issuedOn ?? "");
  // Training: a "valid until" equal to the worked-out one is left empty, so it follows the day it was done.
  const [expiresOn, setExpiresOn] = useState(() => {
    const stored = doc.expiresOn ?? "";
    const own =
      training && rule.expiry === "period" && doc.issuedOn && rule.periodValue && rule.periodUnit
        ? expiryFrom(doc.issuedOn, rule.periodValue, rule.periodUnit)
        : null;
    return stored === own ? "" : stored;
  });
  const [comment, setComment] = useState("");
  const worked =
    rule.expiry === "period" && issuedOn && rule.periodValue && rule.periodUnit
      ? expiryFrom(issuedOn, rule.periodValue, rule.periodUnit)
      : null;
  const fmt = (d: string) => formatDate(d, dates.dateFormat, dates.timeZone);

  function decide(decision: "confirm" | "send_back") {
    run(
      () =>
        checkDocument(
          doc.id,
          { decision, number, issuedOn, expiresOn: rule.expiry === "period" && !training ? "" : expiresOn, comment },
          rule.area,
        ),
      onDone,
    );
  }

  return (
    <div className="grid gap-6 md:grid-cols-[1.15fr_1fr]">
      <FilePreview files={doc.files.map((f) => ({ key: f.path, name: f.name, type: f.type, url: links[f.path] }))} />

      <div className="space-y-4">
        <div>
          <p className="font-medium">{item.personName}</p>
          <p className="text-xs text-nq-ink3">{item.personRoles}</p>
          <p className="mt-3 text-[15px] font-medium">{rule.name}</p>
          <p className="text-xs text-nq-ink3">
            Uploaded by {doc.uploadedByName} · {formatDateTime(doc.createdAt, dates.dateFormat, dates.timeZone)}
          </p>
          {rule.typeId && (
            <p className="text-xs text-nq-ink3">
              {training ? "Valid for" : "Expiry"}: {expiryText(rule, rule.area)}
            </p>
          )}
          {doc.provider && <p className="text-xs text-nq-ink3">Provider: {doc.provider}</p>}
        </div>
        {rule.askNumber && (
          <Field label="Number" htmlFor="check-number">
            <Input id="check-number" value={number} maxLength={NUMBER_MAX} onChange={(e) => setNumber(e.target.value)} />
          </Field>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field label={training ? "Done on *" : rule.expiry === "period" ? "Issued on *" : "Issued on"} htmlFor="check-issued">
            <Input id="check-issued" type="date" value={issuedOn} onChange={(e) => setIssuedOn(e.target.value)} />
          </Field>
          {training ? (
            <Field label={rule.expiry === "written" ? "Valid until *" : "Valid until"} htmlFor="check-expires">
              <Input id="check-expires" type="date" value={expiresOn || worked || ""} onChange={(e) => setExpiresOn(e.target.value)} />
            </Field>
          ) : rule.expiry === "period" ? (
            <div className="space-y-1.5">
              <p className="text-[13px] text-nq-ink2">Expires on</p>
              <p className="pt-2 text-sm">{worked ? fmt(worked) : "—"}</p>
            </div>
          ) : (
            <Field label={rule.expiry === "written" ? "Expires on *" : "Expires on"} htmlFor="check-expires">
              <Input id="check-expires" type="date" value={expiresOn} onChange={(e) => setExpiresOn(e.target.value)} />
            </Field>
          )}
        </div>
        <p className="rounded-lg bg-nq-page px-3 py-2 text-xs text-nq-ink2">
          Check that the file can be read, is {item.personName}&apos;s and the dates match. You can correct them before
          confirming.
        </p>
        {item.before && isCorrection(doc, item.before) && (
          <div className="rounded-lg border border-nq-line px-3 py-2 text-xs text-nq-ink2">
            <p className="font-medium text-nq-ink">A correction of the details: the file is the same.</p>
            <p className="mt-1">
              Before:{" "}
              {[
                item.before.name && !rule.typeId ? item.before.name : null,
                item.before.number ? `number ${item.before.number}` : null,
                item.before.issuedOn ? `${training ? "done" : "issued"} ${fmt(item.before.issuedOn)}` : null,
                item.before.expiresOn ? `expires ${fmt(item.before.expiresOn)}` : null,
              ]
                .filter(Boolean)
                .join(" · ") || "no number or dates"}
            </p>
          </div>
        )}
        {item.before && (
          <p className="text-xs text-nq-ink3">
            Now valid: the one confirmed {item.before.checkedAt ? fmt(item.before.checkedAt) : ""}
            {item.before.expiresOn ? `, ${item.before.expiresOn < dates.today ? "expired" : "until"} ${fmt(item.before.expiresOn)}` : ""}
            . It stays valid until this one is confirmed.
          </p>
        )}
        <Field label="Why are you sending it back? (only to send it back)" htmlFor="check-comment">
          <textarea
            id="check-comment"
            className={textareaClass}
            maxLength={COMMENT_MAX}
            value={comment}
            placeholder="e.g. The photo is blurry, please upload it again"
            onChange={(e) => setComment(e.target.value)}
          />
        </Field>
        <FormError message={error} />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" disabled={pending} onClick={() => decide("send_back")}>
            Send back
          </Button>
          <Button type="button" disabled={pending} onClick={() => decide("confirm")}>
            {pending ? "Saving..." : "Confirm"}
          </Button>
        </div>
      </div>
    </div>
  );
}
