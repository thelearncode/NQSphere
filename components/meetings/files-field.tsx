"use client";

import { useState } from "react";
import { Paperclip, X } from "lucide-react";
import { FILE_ACCEPT, uploadToFolder, type StoredFile } from "@/lib/files/upload";
import { FILES_MAX } from "@/lib/meetings/types";

// The proof of a decision: the email saved as PDF, a screenshot, a photo. It goes to the private bucket of the service.

export function FilesField({
  serviceId,
  files,
  onChange,
  onError,
}: {
  serviceId: string;
  files: StoredFile[];
  onChange: (next: StoredFile[]) => void;
  onError: (message: string | null) => void;
}) {
  const [uploading, setUploading] = useState(false);

  async function attach(list: File[]) {
    if (!list.length) return;
    if (files.length + list.length > FILES_MAX) {
      onError(`At most ${FILES_MAX} files.`);
      return;
    }
    onError(null);
    setUploading(true);
    const added: StoredFile[] = [];
    for (const file of list) {
      if (!FILE_ACCEPT.split(",").includes(file.type)) {
        onError(`"${file.name}" can't be attached: only PDF and photos. Save an email as PDF, or paste its text.`);
        continue;
      }
      const result = await uploadToFolder(`${serviceId}/decisions/`, file);
      if ("error" in result) onError(result.error);
      else added.push(result);
    }
    setUploading(false);
    if (added.length) onChange([...files, ...added]);
  }

  return (
    <div className="space-y-1">
      {files.map((f) => (
        <p key={f.path} className="flex items-center gap-1.5 text-[13px]">
          <Paperclip className="size-3.5 text-nq-ink3" strokeWidth={1.75} />
          <span className="min-w-0 flex-1 truncate">{f.name}</span>
          <button
            type="button"
            aria-label={`Remove ${f.name}`}
            className="rounded p-0.5 text-nq-ink3 hover:bg-nq-hover"
            onClick={() => onChange(files.filter((x) => x.path !== f.path))}
          >
            <X className="size-3.5" strokeWidth={1.75} />
          </button>
        </p>
      ))}
      <label
        className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-nq-line2 px-3 py-2 text-[13px] text-nq-ink3 hover:bg-nq-hover"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void attach([...e.dataTransfer.files]);
        }}
      >
        <Paperclip className="size-4" strokeWidth={1.75} />
        {uploading ? "Uploading…" : "Drop a PDF or a screenshot here, or choose it"}
        <input
          type="file"
          multiple
          accept={FILE_ACCEPT}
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
