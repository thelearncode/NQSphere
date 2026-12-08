"use client";

import { useState } from "react";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/app-shell/page-parts";
import { FormError, Notice } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { Brand } from "@/components/app-shell/brand";
import type { Logo } from "@/lib/services/logo";
import { removeServiceLogo, saveServiceLogo } from "../logo-actions";

// The logo, shown as it will look at the top of the menu.

/** Fits the picture in 600 x 200 as a PNG (it keeps a transparent background). */
async function fitLogo(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 600 / bitmap.width, 200 / bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("no picture");
  return blob;
}

export function LogoPanel({ serviceId, name, logo }: { serviceId: string; name: string; logo: Logo | null }) {
  const [notice, setNotice] = useState<string | null>(null);
  const { pending, error, setError, run } = useAction();

  async function choose(file: File | undefined) {
    if (!file) return;
    setError(null);
    let fitted: Blob;
    try {
      fitted = await fitLogo(file);
    } catch {
      return setError("This picture could not be read. Choose a PNG, JPG or WebP.");
    }
    const form = new FormData();
    form.set("file", fitted, "logo.png");
    run(() => saveServiceLogo(serviceId, form), setNotice);
  }

  return (
    <>
      <Notice message={notice} onClose={() => setNotice(null)} />
      <Panel className="space-y-3">
        <div className="flex flex-wrap items-center gap-4">
          <div className="min-w-[240px] rounded-lg border border-nq-line">
            <Brand name={name} logo={logo} />
          </div>
          <Button asChild size="sm" variant="outline">
            <label className="cursor-pointer">
              <Upload strokeWidth={1.75} />
              {pending ? "Saving..." : logo ? "Replace" : "Upload logo"}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                disabled={pending}
                onChange={(e) => {
                  void choose(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
          </Button>
          {logo && (
            <Button
              size="sm"
              variant="outline"
              disabled={pending}
              onClick={() => run(() => removeServiceLogo(serviceId), setNotice)}
            >
              Remove
            </Button>
          )}
        </div>
        <p className="text-xs text-nq-ink3">
          This is what everybody of the service sees at the top of the menu, and it prints on the course certificates. It
          shows on its own, without the name. Best with a transparent or white background.
        </p>
        <FormError message={error} />
      </Panel>
    </>
  );
}
