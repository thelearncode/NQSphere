"use client";

import { useState } from "react";
import { Paperclip, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { FILES_BUCKET, MAX_FILE_BYTES, MAX_FILES_PER_FIELD, type FileAnswer } from "@/lib/forms/types";

// Evidence: files and photos attached to what is written in a plan (a note, or the update of an action): training
// certificates, photos of what was done, reflections (docs/base-growth-plan.md; Irene, 07/12/2026: "en las acciones necesito
// poder subir evidencias"). The same in every place: the file goes to the private bucket of the service and the note keeps
// its path; the server checks the paths again (lib/growth/actions.ts, checkFiles).

export function useEvidence(serviceId: string) {
  const [attached, setAttached] = useState<FileAnswer[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function attach(list: FileList | null) {
    if (!list?.length) return;
    if (attached.length + list.length > MAX_FILES_PER_FIELD) {
      setError(`At most ${MAX_FILES_PER_FIELD} files in a note.`);
      return;
    }
    const tooBig = [...list].find((f) => f.size > MAX_FILE_BYTES);
    if (tooBig) {
      setError(`"${tooBig.name}" is too big (at most ${MAX_FILE_BYTES / 1024 / 1024} MB).`);
      return;
    }
    setError(null);
    setUploading(true);
    const supabase = createClient();
    const added: FileAnswer[] = [];
    for (const file of list) {
      const name = file.name.replace(/[^A-Za-z0-9._-]+/g, "_").slice(-100) || "file";
      const path = `${serviceId}/growth_evidence/${crypto.randomUUID()}/${name}`;
      const { error: upError } = await supabase.storage
        .from(FILES_BUCKET)
        .upload(path, file, { contentType: file.type || undefined, upsert: false });
      if (upError) {
        setError(`"${file.name}" could not be uploaded: ${upError.message}`);
        break;
      }
      added.push({ path, name: file.name.slice(0, 200), size: file.size, type: file.type });
    }
    setUploading(false);
    if (added.length) setAttached((a) => [...a, ...added]);
  }

  return {
    attached,
    uploading,
    error,
    attach,
    remove: (path: string) => setAttached((a) => a.filter((x) => x.path !== path)),
    reset: () => setAttached([]),
  };
}

/** The files chosen so far and the button to attach more. Show `ev.error` with the form's other errors. */
export function EvidencePicker({ ev, disabled }: { ev: ReturnType<typeof useEvidence>; disabled?: boolean }) {
  return (
    <>
      {ev.attached.length > 0 && (
        <ul className="space-y-0.5 text-[13px]">
          {ev.attached.map((f) => (
            <li key={f.path} className="flex items-center gap-1.5">
              <Paperclip className="size-3.5 text-nq-ink3" strokeWidth={1.75} />
              <span className="min-w-0 flex-1 truncate">{f.name}</span>
              <button
                type="button"
                aria-label={`Remove ${f.name}`}
                className="rounded p-0.5 text-nq-ink3 hover:bg-nq-hover"
                onClick={() => ev.remove(f.path)}
              >
                <X className="size-3.5" strokeWidth={1.75} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-1 text-[13px] text-nq-ink2 hover:bg-nq-hover">
        <Paperclip className="size-4" strokeWidth={1.75} />
        {ev.uploading ? "Uploading..." : "Attach evidence"}
        <input
          type="file"
          multiple
          className="sr-only"
          disabled={ev.uploading || disabled}
          onChange={(e) => {
            void ev.attach(e.target.files);
            e.target.value = "";
          }}
        />
      </label>
    </>
  );
}

/** The files already attached to a note, as links (valid for an hour: made after checking who may see the plan). */
export function EvidenceList({ files, links }: { files: FileAnswer[]; links: Record<string, string> }) {
  if (files.length === 0) return null;
  return (
    <ul className="mt-1 space-y-0.5 text-[13px]">
      {files.map((f) => (
        <li key={f.path} className="flex items-center gap-1.5">
          <Paperclip className="size-3.5 text-nq-ink3" strokeWidth={1.75} />
          {links[f.path] ? (
            <a href={links[f.path]} target="_blank" rel="noreferrer" className="text-nq-acc hover:underline">
              {f.name}
            </a>
          ) : (
            <span>{f.name}</span>
          )}
        </li>
      ))}
    </ul>
  );
}
