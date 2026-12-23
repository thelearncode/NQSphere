"use client";

import { useState, useTransition } from "react";
import { FormError, textareaClass } from "@/components/app-shell/form-parts";
import { later, SignatureTable, type SignatureRow } from "@/components/care-plans/signature-table";
import { SignatureBox } from "@/components/signature/signature-box";
import { Button } from "@/components/ui/button";
import { formatDate, type DateFormat } from "@/lib/date-format";
import { signAssessment } from "@/lib/risk/actions";
import { wordCount, type Blocker } from "@/lib/risk/model";
import type { RaFile } from "@/lib/risk/read";
import { levelOf, SECTION_LABELS, type SectionKey, type SignRole } from "@/lib/risk/types";

// The two signatures of a risk assessment (docs/base-risk-assessments.md; Irene, 23/12/2026: "Sea quien sea que empiece
// ambas deben firmarlo"): what is still missing first, then each one signs their own. Once both have signed it cannot be
// changed (docs/base-documentos-firmados.md).

const NAMES: Record<SignRole, string> = { educator: "Educator", coordinator: "Coordinator" };

export function RaSignatures({
  file,
  blockers,
  dirty,
  dateFormat,
  timeZone,
  onShow,
}: {
  file: RaFile;
  blockers: Blocker[];
  dirty: boolean;
  dateFormat: DateFormat;
  timeZone: string;
  onShow: (section: SectionKey) => void;
}) {
  const [image, setImage] = useState<string | null>(null);
  const [readAll, setReadAll] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const signAs = file.signAs;
  const needsNote = signAs === "coordinator" && file.doc.rows.some((r) => !r.na && levelOf(r.after) === "High");
  const ready = Boolean(image) && readAll && !dirty && blockers.length === 0 && (!needsNote || wordCount(note) >= 5);
  const signatureOf = (role: SignRole) => file.signatures.find((s) => s.role === role);

  const rows: SignatureRow[] = (["educator", "coordinator"] as const).map((role) => {
    const signed = signatureOf(role);
    const who = role === "educator" ? `${NAMES[role]}: ${file.educatorName}` : signed ? `${NAMES[role]}: ${signed.name}` : NAMES[role];
    if (signed) {
      return {
        who,
        // eslint-disable-next-line @next/next/no-img-element -- a data URL
        cell: signed.image ? <img src={signed.image} alt={`Signature of ${signed.name}`} className="h-16 w-auto" /> : "Signed",
        date: formatDate(new Date(signed.signedAt), dateFormat, timeZone),
      };
    }
    if (role === signAs) return { who, note: "Your turn", pad: true, cell: <SignatureBox onChange={setImage} disabled={pending} /> };
    return { who, cell: later("Pending") };
  });
  const coordinatorNote = signatureOf("coordinator")?.note;

  const sign = () => {
    if (!signAs || !image) return;
    setError(null);
    startTransition(async () => {
      const result = await signAssessment(file.id, file.version, signAs, image, { readAll, note });
      if (result.error !== undefined) setError(result.error);
    });
  };

  return (
    <div className="space-y-4">
      {signAs && dirty && <p className="rounded-lg bg-nq-warnbg px-4 py-2.5 text-[13px]">Save your changes before signing.</p>}
      {signAs && blockers.length > 0 && (
        <div className="rounded-lg border border-nq-bad/30 bg-nq-badbg px-4 py-3">
          <p className="text-sm font-medium text-nq-bad">Before you can sign</p>
          <ul className="mt-1.5 space-y-1 text-[13px]">
            {blockers.map((b) => (
              <li key={b.text} className="flex flex-wrap items-center gap-2">
                <span>{b.text}</span>
                {b.section !== "signatures" && (
                  <button type="button" className="text-nq-acc hover:underline" onClick={() => onShow(b.section)}>
                    Show me ({SECTION_LABELS[b.section]})
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      <SignatureTable rows={rows} read={!signAs} />
      {coordinatorNote && (
        <p className="text-[13px]">
          <span className="font-medium">Why the High lines are accepted:</span> {coordinatorNote}
        </p>
      )}
      {signAs && (
        <div className="space-y-3">
          {needsNote && (
            <label className="block space-y-1.5">
              <span className="nq-label">A line stays High after the controls: why do you accept it? (at least 5 words)</span>
              <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} className={textareaClass} />
            </label>
          )}
          <label className="flex items-start gap-2.5 text-sm">
            <input type="checkbox" checked={readAll} onChange={(e) => setReadAll(e.target.checked)} className="mt-0.5 size-4 shrink-0 accent-nq-acc" />
            <span>I have read every line of this assessment.</span>
          </label>
          <FormError message={error} />
          <Button type="button" onClick={sign} disabled={!ready || pending}>
            {pending ? "Signing…" : "Sign"}
          </Button>
        </div>
      )}
      {file.status === "draft" && !signAs && <p className="text-[13px] text-nq-ink3">It starts to count when the educator and the coordinator have both signed.</p>}
    </div>
  );
}
