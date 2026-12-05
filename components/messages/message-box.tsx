"use client";

import { useRef, useState, useTransition } from "react";
import { FileText, Paperclip, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { FormError, textareaClass } from "@/components/app-shell/form-parts";
import { FILE_ACCEPT, uploadToFolder, type StoredFile } from "@/lib/files/upload";

// Pieza común of Chat and Helpdesk (docs/base-helpdesk.md, "Piezas comunes"): the box to write a message. Plain text,
// Attach (PDF and photos, through the common upload) and, if the screen gives them, several modes: in Helpdesk "Reply"
// and "Internal note" (yellow). The screen gives the buttons (Send, Send and resolve…); each one answers an error or
// null, and on null the box empties. Chat adds its own things (voice, @mentions) around it.

export type BoxMode = { key: string; label: string; note?: boolean };
export type BoxState = {
  mode: string;
  text: string;
  files: StoredFile[];
  /** The people of `people` whose "@Name" is in the text (Chat's mentions); empty without people. */
  mentions: string[];
};
/** Someone who can be mentioned with @ (Chat, in groups). */
export type BoxPerson = { id: string; name: string };
export type BoxButton = {
  label: string;
  primary?: boolean;
  /** Only in some modes (by key); in every mode if missing. */
  modes?: string[];
  onClick: (state: BoxState) => Promise<string | null>;
};

export function MessageBox({
  modes,
  folder,
  maxFiles = 5,
  buttons,
  hint,
  placeholder = "Write a message",
  maxLength = 5000,
  rows = 4,
  enterSends = false,
  filesAlone = false,
  extra,
  people,
}: {
  modes?: BoxMode[];
  /** Where Attach uploads ("<service id>/<menu>/"); null: no Attach. */
  folder: string | null;
  maxFiles?: number;
  buttons: BoxButton[];
  /** A short line next to Attach, per mode ("James gets an email saying there is a reply"). */
  hint?: (mode: string) => React.ReactNode;
  placeholder?: string;
  maxLength?: number;
  // Optional, used by Chat (docs/base-chat.md):
  rows?: number;
  /** Enter sends with the first button; Shift+Enter makes a new line. */
  enterSends?: boolean;
  /** A message can be only files (a photo without text). */
  filesAlone?: boolean;
  /** More buttons next to Attach (Chat's voice message). */
  extra?: React.ReactNode;
  /** Typing @ offers these people; the ones written go in BoxState.mentions. */
  people?: BoxPerson[];
}) {
  const [mode, setMode] = useState(modes?.[0]?.key ?? "message");
  const [text, setText] = useState("");
  const [files, setFiles] = useState<StoredFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  // The word after an @ being typed, if any (to offer people).
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const offers =
    people && mentionQuery !== null
      ? people.filter((p) => p.name.toLowerCase().split(/\s+/).some((w) => w.startsWith(mentionQuery.toLowerCase()))).slice(0, 6)
      : [];

  function typed(value: string, caret: number) {
    setText(value);
    if (!people?.length) return;
    const m = /(?:^|\s)@([^\s@]{0,30})$/.exec(value.slice(0, caret));
    setMentionQuery(m ? m[1] : null);
  }

  function mention(p: BoxPerson) {
    const el = textRef.current;
    const caret = el?.selectionStart ?? text.length;
    const before = text.slice(0, caret).replace(/@([^\s@]{0,30})$/, `@${p.name} `);
    setText(before + text.slice(caret));
    setMentionQuery(null);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(before.length, before.length);
    });
  }
  const note = modes?.find((m) => m.key === mode)?.note ?? false;

  async function attach(list: FileList | null) {
    if (!list || !folder) return;
    setError(null);
    setUploading(true);
    const next = [...files];
    for (const f of Array.from(list)) {
      if (next.length >= maxFiles) {
        setError(`At most ${maxFiles} files.`);
        break;
      }
      const r = await uploadToFolder(folder, f);
      if ("error" in r) setError(r.error);
      else next.push(r);
    }
    setFiles(next);
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
  }

  function press(b: BoxButton) {
    setError(null);
    if (!text.trim() && !(filesAlone && files.length)) {
      setError("Write the message first.");
      return;
    }
    const mentions = (people ?? []).filter((p) => text.includes(`@${p.name}`)).map((p) => p.id);
    startTransition(async () => {
      const problem = await b.onClick({ mode, text: text.trim(), files, mentions });
      if (problem) setError(problem);
      else {
        setText("");
        setFiles([]);
      }
    });
  }

  return (
    <div className={cn("rounded-xl border p-3", note ? "border-amber-300 bg-amber-50" : "border-nq-line bg-white")}>
      {modes && modes.length > 1 && (
        <div className="mb-2 flex gap-1">
          {modes.map((m) => (
            <button
              key={m.key}
              type="button"
              onClick={() => setMode(m.key)}
              className={cn(
                "rounded-md px-2.5 py-1 text-[13px]",
                m.key === mode ? (m.note ? "bg-amber-200 text-amber-900" : "bg-nq-ink text-white") : "text-nq-ink2 hover:bg-nq-page",
              )}
            >
              {m.label}
            </button>
          ))}
        </div>
      )}
      <div className="relative">
        <textarea
          ref={textRef}
          value={text}
          onChange={(e) => typed(e.target.value, e.target.selectionStart ?? e.target.value.length)}
          onKeyDown={(e) => {
            if (offers.length && (e.key === "Enter" || e.key === "Tab")) {
              e.preventDefault();
              mention(offers[0]);
              return;
            }
            if (e.key === "Escape") setMentionQuery(null);
            if (enterSends && e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              const first = buttons.find((b) => !b.modes || b.modes.includes(mode));
              if (first && !pending && !uploading) press(first);
            }
          }}
          placeholder={placeholder}
          maxLength={maxLength}
          rows={rows}
          className={cn(textareaClass, note && "bg-white")}
        />
        {offers.length > 0 && (
          <ul className="absolute bottom-full left-0 z-10 mb-1 w-64 overflow-hidden rounded-lg border border-nq-line bg-white py-1 shadow-lg">
            {offers.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    mention(p);
                  }}
                  className="w-full px-3 py-1.5 text-left text-[13px] hover:bg-nq-page"
                >
                  {p.name}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {files.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {files.map((f, i) => (
            <span key={f.path} className="inline-flex max-w-[260px] items-center gap-1.5 rounded-lg border border-nq-line bg-white px-2 py-1 text-[13px]">
              <FileText className="size-4 shrink-0 text-nq-ink3" strokeWidth={1.75} />
              <span className="truncate">{f.name}</span>
              <button
                type="button"
                aria-label={`Remove ${f.name}`}
                onClick={() => setFiles(files.filter((_, j) => j !== i))}
                className="rounded p-0.5 text-nq-ink3 hover:bg-nq-hover"
              >
                <X className="size-3.5" strokeWidth={2} />
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="mt-2">
        <FormError message={error} />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {folder && (
          <>
            <input
              ref={fileRef}
              type="file"
              multiple
              accept={FILE_ACCEPT}
              className="hidden"
              onChange={(e) => attach(e.target.files)}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={uploading || pending || files.length >= maxFiles}
              onClick={() => fileRef.current?.click()}
            >
              <Paperclip strokeWidth={1.75} /> {uploading ? "Uploading..." : "Attach"}
            </Button>
          </>
        )}
        {extra}
        {hint && <span className="text-xs text-nq-ink3">{hint(mode)}</span>}
        <span className="ml-auto flex gap-2">
          {buttons
            .filter((b) => !b.modes || b.modes.includes(mode))
            .map((b) => (
              <Button
                key={b.label}
                type="button"
                size="sm"
                variant={b.primary ? "default" : "outline"}
                disabled={pending || uploading}
                onClick={() => press(b)}
              >
                {b.label}
              </Button>
            ))}
        </span>
      </div>
    </div>
  );
}
