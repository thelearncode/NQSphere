"use client";

import { createContext, useContext, useRef, useState } from "react";
import { FileUp, ImagePlus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CropImage } from "@/components/files/crop-image";
import type { CourseFile } from "@/lib/courses/content";

// The files of the course being written. The editor says where they go (the course's folder); the fields only ask.

export type EditorFiles = {
  folder: string;
  /** path -> link to see it. */
  urls: Record<string, string>;
  upload: (file: File) => Promise<CourseFile | { error: string }>;
  /** Changes on undo and redo, to start the text editors again. */
  epoch: number;
};

export const FilesContext = createContext<EditorFiles | null>(null);

export function useEditorFiles(): EditorFiles {
  const files = useContext(FilesContext);
  if (!files) throw new Error("The fields of the editor go inside the editor.");
  return files;
}

/** A button that opens the computer's files and gives the one chosen. */
function ChooseFile({ accept, label, onFile, busy }: { accept: string; label: string; onFile: (f: File) => void; busy: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => input.current?.click()}>
        {accept.startsWith("image") ? <ImagePlus /> : <FileUp />}
        {busy ? "Uploading..." : label}
      </Button>
      <input
        ref={input}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) onFile(file);
        }}
      />
    </>
  );
}

function useUpload(onUploaded: (file: CourseFile) => void) {
  const { upload } = useEditorFiles();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const send = async (file: File) => {
    setBusy(true);
    setError("");
    const result = await upload(file);
    setBusy(false);
    if ("error" in result) setError(result.error);
    else onUploaded(result);
  };
  return { busy, error, send };
}

/** A photo: choose it, then the part that shows (16:9). */
export function PhotoPicker({
  value,
  onChange,
  maxWidth,
  label = "Choose a photo",
}: {
  value: CourseFile | null;
  onChange: (file: CourseFile | null) => void;
  maxWidth?: number;
  label?: string;
}) {
  const { urls } = useEditorFiles();
  const [chosen, setChosen] = useState<File | null>(null);
  const { busy, error, send } = useUpload(onChange);
  const url = value ? urls[value.path] : undefined;
  return (
    <div className="space-y-2">
      {value && (
        // eslint-disable-next-line @next/next/no-img-element -- a signed link of the private bucket, not a static image
        <img src={url} alt="" className="aspect-video w-full rounded-[14px] bg-nq-page object-cover" />
      )}
      <div className="flex flex-wrap items-center gap-2">
        <ChooseFile accept="image/jpeg,image/png,image/webp" label={value ? "Replace photo" : label} onFile={setChosen} busy={busy} />
        {value && (
          <Button type="button" variant="outline" size="sm" onClick={() => onChange(null)}>
            <Trash2 /> Remove
          </Button>
        )}
      </div>
      {error && <p className="text-[13px] text-nq-bad">{error}</p>}
      <CropImage
        file={chosen}
        maxWidth={maxWidth}
        onClose={() => setChosen(null)}
        onDone={(cropped) => {
          setChosen(null);
          void send(cropped);
        }}
      />
    </div>
  );
}

/** A file that is not a photo: sound or document. */
export function FilePicker({
  value,
  accept,
  label,
  onChange,
}: {
  value: CourseFile | null;
  accept: string;
  label: string;
  onChange: (file: CourseFile) => void;
}) {
  const { busy, error, send } = useUpload(onChange);
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-2.5">
        <ChooseFile accept={accept} label={value ? "Replace the file" : label} onFile={(f) => void send(f)} busy={busy} />
        {value && <span className="min-w-0 truncate text-[13px] text-nq-ink2">{value.name}</span>}
      </div>
      {error && <p className="text-[13px] text-nq-bad">{error}</p>}
    </div>
  );
}
