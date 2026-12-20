"use client";

import { useState } from "react";
import { Camera, FileText, X } from "lucide-react";
import { uploadToFolder, type StoredFile } from "@/lib/files/upload";
import { logFolder, PHOTOS_MAX } from "@/lib/educator-log/types";

const PHOTO_ACCEPT = "image/jpeg,image/png,image/webp,application/pdf";

/** The photos (or a PDF) that show a to do was done. They go straight to the private bucket of the service (lib/files). */
export function PhotosField({
  serviceId,
  photos,
  onChange,
  onError,
}: {
  serviceId: string;
  photos: (StoredFile & { url?: string })[];
  onChange: (next: StoredFile[]) => void;
  onError: (message: string | null) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [previews, setPreviews] = useState<Record<string, string>>({});

  async function attach(list: File[]) {
    if (!list.length) return;
    if (photos.length + list.length > PHOTOS_MAX) {
      onError(`At most ${PHOTOS_MAX} photos.`);
      return;
    }
    onError(null);
    setUploading(true);
    const added: StoredFile[] = [];
    const urls: Record<string, string> = {};
    for (const file of list) {
      if (!PHOTO_ACCEPT.split(",").includes(file.type)) {
        onError(`"${file.name}" can't be attached: only photos and PDF.`);
        continue;
      }
      const result = await uploadToFolder(logFolder(serviceId), file);
      if ("error" in result) onError(result.error);
      else {
        added.push(result);
        if (file.type.startsWith("image/")) urls[result.path] = URL.createObjectURL(file);
      }
    }
    setUploading(false);
    setPreviews((p) => ({ ...p, ...urls }));
    if (added.length) onChange([...photos, ...added]);
  }

  return (
    <div className="flex flex-wrap gap-2.5">
      {photos.map((p) => (
        <span key={p.path} className="relative flex size-24 items-center justify-center overflow-hidden rounded-[10px] border border-nq-line2 bg-nq-page">
          {previews[p.path] ? (
            // eslint-disable-next-line @next/next/no-img-element -- a local preview of the photo just chosen
            <img src={previews[p.path]} alt={p.name} className="size-full object-cover" />
          ) : (
            <span className="flex flex-col items-center gap-1 px-1 text-center text-[11px] text-nq-ink3">
              <FileText className="size-6" strokeWidth={1.5} />
              <span className="line-clamp-2 break-all">{p.name}</span>
            </span>
          )}
          <button
            type="button"
            aria-label={`Remove ${p.name}`}
            className="absolute right-1 top-1 rounded-full bg-nq-ink p-0.5 text-white"
            onClick={() => onChange(photos.filter((x) => x.path !== p.path))}
          >
            <X className="size-3" strokeWidth={2} />
          </button>
        </span>
      ))}
      <label className="flex size-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-[10px] border border-dashed border-nq-line2 text-[12px] text-nq-acc hover:bg-nq-hover">
        <Camera className="size-5" strokeWidth={1.75} />
        {uploading ? "Uploading…" : "Add photo or file"}
        <input
          type="file"
          accept={PHOTO_ACCEPT}
          multiple
          capture="environment"
          className="sr-only"
          disabled={uploading}
          onChange={(e) => {
            void attach([...(e.target.files ?? [])]);
            e.target.value = "";
          }}
        />
      </label>
    </div>
  );
}
