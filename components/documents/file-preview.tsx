"use client";

import { useState } from "react";
import { ExternalLink } from "lucide-react";

export type PreviewFile = { key: string; name: string; type: string; url?: string };

/**
 * The file of a document, big, with its other files below to switch (the front and the back). The same piece for
 * checking a document and for uploading one (Irene, 05/12/2026: she liked seeing the file while typing the dates).
 */
export function FilePreview({ files, empty }: { files: PreviewFile[]; empty?: string }) {
  const [shown, setShown] = useState(0);
  const file = files[Math.min(shown, files.length - 1)] ?? null;
  const link = file?.url;
  const isImage = file?.type.startsWith("image/");

  return (
    <div>
      <div className="flex h-[480px] items-center justify-center overflow-hidden rounded-xl bg-nq-page">
        {!file ? (
          <p className="px-6 text-center text-[13px] text-nq-ink3">{empty ?? "No file."}</p>
        ) : !link ? (
          <p className="text-[13px] text-nq-ink3">The file can&apos;t be shown.</p>
        ) : isImage ? (
          // eslint-disable-next-line @next/next/no-img-element -- a signed or local link, not a static image
          <img src={link} alt={file.name} className="max-h-full max-w-full object-contain" />
        ) : (
          <iframe src={link} title={file.name} className="size-full" />
        )}
      </div>
      {file && (
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-nq-ink3">
          {files.map((f, i) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setShown(i)}
              className={f === file ? "font-medium text-nq-ink" : "hover:text-nq-ink2"}
            >
              {f.name}
            </button>
          ))}
          {link && (
            <a href={link} target="_blank" rel="noreferrer" className="ml-auto inline-flex items-center gap-1 text-nq-acc">
              Open full size <ExternalLink className="size-3.5" strokeWidth={1.75} />
            </a>
          )}
        </div>
      )}
    </div>
  );
}
