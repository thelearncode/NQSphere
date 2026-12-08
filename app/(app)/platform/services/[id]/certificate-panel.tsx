"use client";

import { useState } from "react";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/app-shell/page-parts";
import { Field, FormError, Notice, textareaClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { CertificateSheet } from "@/components/courses/certificate-sheet";
import { CERTIFICATE_COLOURS, FOOT_MAX, SIGNER_MAX, type CertificateFormat } from "@/lib/courses/certificate-format";
import { cn } from "@/lib/utils";
import { saveCertificateFormat } from "../certificate-actions";

// The choices of the certificate, with the same sheet that prints beside them.

/** The photo of a signature, made small, with the paper taken away (light pixels become transparent). */
async function fitSignature(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 480 / bitmap.width, 160 / bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const picture = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const p = picture.data;
  for (let i = 0; i < p.length; i += 4) {
    if (0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2] > 165) p[i + 3] = 0;
  }
  ctx.putImageData(picture, 0, 0);
  return canvas.toDataURL("image/png");
}

export function CertificatePanel({
  serviceId,
  serviceName,
  logo,
  initial,
  sample,
}: {
  serviceId: string;
  serviceName: string;
  logo: string | null;
  initial: CertificateFormat;
  /** The dates of the preview, already written. */
  sample: { completed: string; until: string };
}) {
  const [v, setV] = useState(initial);
  const [notice, setNotice] = useState<string | null>(null);
  const { pending, error, setError, run } = useAction();
  const set = (patch: Partial<CertificateFormat>) => setV((old) => ({ ...old, ...patch }));
  const dirty = (Object.keys(initial) as (keyof CertificateFormat)[]).some((k) => v[k] !== initial[k]);

  async function choose(file: File | undefined) {
    if (!file) return;
    setError(null);
    try {
      set({ signature: await fitSignature(file) });
    } catch {
      setError("This picture could not be read. Choose a PNG, JPG or WebP.");
    }
  }

  return (
    <>
      <Notice message={notice} onClose={() => setNotice(null)} />
      <div className="grid items-start gap-4 xl:grid-cols-[320px_minmax(0,1fr)]">
        <Panel className="space-y-4">
          <div className="space-y-1.5">
            <p className="text-[13px] text-nq-ink2">Colour of the frame, the seal and the course name</p>
            <div className="flex gap-2">
              {CERTIFICATE_COLOURS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Colour ${c}`}
                  aria-pressed={v.colour === c}
                  onClick={() => set({ colour: c })}
                  style={{ background: c }}
                  className={cn(
                    "size-7 rounded-full ring-offset-2",
                    v.colour === c ? "ring-2 ring-nq-ink" : "ring-1 ring-nq-line2",
                  )}
                />
              ))}
            </div>
          </div>
          <Field label="Signed by (name)" htmlFor="cert-name" hint="Empty: the certificate has no signature.">
            <Input id="cert-name" value={v.signerName} maxLength={SIGNER_MAX} onChange={(e) => set({ signerName: e.target.value })} />
          </Field>
          <Field label="Position" htmlFor="cert-role">
            <Input
              id="cert-role"
              value={v.signerRole}
              maxLength={SIGNER_MAX}
              placeholder="e.g. Nominated Supervisor"
              onChange={(e) => set({ signerRole: e.target.value })}
            />
          </Field>
          <div className="space-y-1.5">
            <p className="text-[13px] text-nq-ink2">Signature</p>
            <div className="flex flex-wrap gap-2">
              <Button asChild size="sm" variant="outline">
                <label className="cursor-pointer">
                  <Upload strokeWidth={1.75} />
                  {v.signature ? "Replace picture" : "Upload picture"}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="sr-only"
                    onChange={(e) => {
                      void choose(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                </label>
              </Button>
              {v.signature && (
                <Button type="button" size="sm" variant="outline" onClick={() => set({ signature: null })}>
                  Remove
                </Button>
              )}
            </div>
            <p className="text-xs text-nq-ink3">A photo of the signature on white paper. Without it, a line to sign by hand.</p>
          </div>
          <Field label="Text at the foot (optional)" htmlFor="cert-foot">
            <textarea
              id="cert-foot"
              className={textareaClass}
              value={v.foot}
              maxLength={FOOT_MAX}
              placeholder="e.g. approval number, address"
              onChange={(e) => set({ foot: e.target.value })}
            />
          </Field>
          <FormError message={error} />
          <div className="flex items-center justify-end gap-2">
            {dirty && <span className="mr-auto text-xs text-nq-ink3">Unsaved changes</span>}
            <Button type="button" disabled={!dirty || pending} onClick={() => run(() => saveCertificateFormat(serviceId, v), setNotice)}>
              {pending ? "Saving..." : "Save"}
            </Button>
          </div>
        </Panel>
        <div>
          <CertificateSheet
            preview
            person="Jane Smith"
            service={serviceName}
            logo={logo}
            format={v}
            title="Safe sleep"
            completed={sample.completed}
            until={sample.until}
            number="7F3A91C2"
          />
          <p className="mt-3 rounded-lg bg-[#FAFAF8] px-3 py-2.5 text-[12.5px] text-nq-ink2">
            A preview with an invented person. A certificate keeps who signed on the day the course was completed: a new
            signature does not change old certificates.
          </p>
        </div>
      </div>
    </>
  );
}
