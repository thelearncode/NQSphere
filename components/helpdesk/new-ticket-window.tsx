"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRightCircle, FileText, Paperclip, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/app-shell/modal";
import { Field, FormError, selectClass, textareaClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { FILE_ACCEPT, uploadToFolder, type StoredFile } from "@/lib/files/upload";
import { createTicket, goesToOf } from "@/lib/helpdesk/actions";
import {
  APP_PROBLEM_TYPE,
  BODY_MAX,
  helpdeskFolder,
  MAX_TICKET_FILES,
  SUBJECT_MAX,
  type Family,
  type HdType,
} from "@/lib/helpdesk/types";

// The new ticket window, the same for every role (docs/base-helpdesk.md, points 2 to 4). She picks what it is about
// (buttons: there are few), and the window says who it goes to before she sends it. Subject, text, files and "This is
// stopping my work" (High priority). No priority to choose. The coordinator or the office can write it for a family
// (after a call): that family does not see it.

export function NewTicketWindow({
  open,
  onClose,
  onCreated,
  types,
  families,
  serviceId,
  isParent,
  appProblem,
  start,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (href: string) => void;
  types: HdType[];
  families: Family[];
  serviceId: string;
  isParent: boolean;
  /** Opened from "Report an Error" of Got a Good Idea?: "Problem with the app" already chosen. */
  appProblem: boolean;
  /** Opened from another screen about something ("Something is wrong" of a procedure): its type and subject written. */
  start?: { typeNames: string[]; subject: string };
}) {
  return (
    <Modal open={open} onClose={onClose} title="New ticket" wide>
      <Form
        onCreated={onCreated}
        onClose={onClose}
        types={types}
        families={families}
        serviceId={serviceId}
        isParent={isParent}
        appProblem={appProblem}
        start={start}
      />
    </Modal>
  );
}

function Form({
  onCreated,
  onClose,
  types,
  families,
  serviceId,
  isParent,
  appProblem,
  start,
}: Omit<Parameters<typeof NewTicketWindow>[0], "open">) {
  const [forId, setForId] = useState<string | null>(null);
  const choosable = types.filter((t) => !t.archived && (forId ? t.roleCodes.includes("PARENT") : t.mine));
  const [typeId, setTypeId] = useState<string | null>(() => {
    const wanted = start?.typeNames ?? (appProblem ? [APP_PROBLEM_TYPE] : []);
    for (const name of wanted) {
      const type = types.find((t) => !t.archived && t.mine && t.name.toLowerCase() === name.toLowerCase());
      if (type) return type.id;
    }
    return null;
  });
  const [goes, setGoes] = useState<{ label: string; detail: string } | null>(null);
  const [subject, setSubject] = useState(start?.subject ?? "");
  const [body, setBody] = useState("");
  const [files, setFiles] = useState<StoredFile[]>([]);
  const [blocking, setBlocking] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const action = useAction();
  const chosen = choosable.find((t) => t.id === typeId) ?? null;

  // Who it goes to, as soon as the type (or the family) is chosen.
  useEffect(() => {
    let live = true;
    if (!chosen) return;
    goesToOf(chosen.id, forId).then((g) => {
      if (live) setGoes(g);
    });
    return () => {
      live = false;
    };
  }, [chosen, forId]);

  async function attach(list: FileList | null) {
    if (!list) return;
    setFileError(null);
    setUploading(true);
    const next = [...files];
    for (const f of Array.from(list)) {
      if (next.length >= MAX_TICKET_FILES) {
        setFileError(`At most ${MAX_TICKET_FILES} files.`);
        break;
      }
      const r = await uploadToFolder(helpdeskFolder(serviceId), f);
      if ("error" in r) setFileError(r.error);
      else next.push(r);
    }
    setFiles(next);
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
  }

  function send() {
    if (!chosen) {
      action.setError("Choose what it is about.");
      return;
    }
    action.run(
      () => createTicket({ typeId: chosen.id, subject, body, files, blocking, forId }),
      (href) => onCreated(href),
    );
  }

  return (
    <div className="space-y-4">
      {families.length > 0 && (
        <Field label="Who is it for?" htmlFor="hd-for" hint="Writing it for a family after a call: the family does not see it.">
          <select
            id="hd-for"
            className={selectClass}
            value={forId ?? ""}
            onChange={(e) => {
              setForId(e.target.value || null);
              setTypeId(null);
              setGoes(null);
            }}
          >
            <option value="">Me</option>
            {families.map((f) => (
              <option key={f.id} value={f.id}>
                A family: {f.name}
              </option>
            ))}
          </select>
        </Field>
      )}

      <div className="space-y-1.5">
        <p className="text-[13px] text-nq-ink2">What is it about?</p>
        {choosable.length ? (
          <div className="flex flex-wrap gap-2">
            {choosable.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTypeId(t.id);
                  setGoes(null);
                }}
                className={cn(
                  "rounded-lg border px-3 py-1.5 text-[13px]",
                  t.id === typeId ? "border-nq-acc bg-nq-accbg text-nq-acc" : "border-nq-line hover:bg-nq-hover",
                )}
              >
                {t.name}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-[13px] text-nq-ink3">There is no ticket type you can choose. Ask the service office.</p>
        )}
      </div>

      {chosen && (
        <div className="flex items-start gap-2.5 rounded-lg bg-nq-page px-3 py-2.5 text-[13px]">
          <ArrowRightCircle className="mt-0.5 size-4 shrink-0 text-nq-acc" strokeWidth={1.75} />
          <div>
            <span className="text-nq-ink3">Goes to </span>
            <span className="font-medium">{goes?.label || "…"}</span>
            {goes?.detail && <span className="block text-xs text-nq-ink3">{goes.detail}</span>}
          </div>
        </div>
      )}

      <Field label="Subject" htmlFor="hd-subject">
        <Input id="hd-subject" value={subject} maxLength={SUBJECT_MAX} onChange={(e) => setSubject(e.target.value)} />
      </Field>
      <Field label="What do you need?" htmlFor="hd-body">
        <textarea
          id="hd-body"
          value={body}
          maxLength={BODY_MAX}
          rows={6}
          onChange={(e) => setBody(e.target.value)}
          className={textareaClass}
        />
      </Field>

      <div className="space-y-2">
        <input ref={fileRef} type="file" multiple accept={FILE_ACCEPT} className="hidden" onChange={(e) => attach(e.target.files)} />
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={uploading || files.length >= MAX_TICKET_FILES}
          onClick={() => fileRef.current?.click()}
        >
          <Paperclip strokeWidth={1.75} /> {uploading ? "Uploading..." : "Attach PDF or photos"}
        </Button>
        {files.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {files.map((f, i) => (
              <span key={f.path} className="inline-flex max-w-[260px] items-center gap-1.5 rounded-lg border border-nq-line px-2 py-1 text-[13px]">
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
        <FormError message={fileError} />
      </div>

      {!isParent && !forId && (
        <label className="flex cursor-pointer items-start gap-2.5 text-[13px]">
          <input type="checkbox" checked={blocking} onChange={(e) => setBlocking(e.target.checked)} className="mt-0.5 size-4 accent-[#185FA5]" />
          <span>
            <span className="font-medium">This is stopping my work</span>
            <span className="block text-xs text-nq-ink3">The ticket starts as High priority.</span>
          </span>
        </label>
      )}

      <FormError message={action.error} />
      <div className="flex justify-end gap-2 border-t border-nq-line pt-4">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="button" onClick={send} disabled={action.pending || uploading}>
          {action.pending ? "Sending..." : "Send"}
        </Button>
      </div>
    </div>
  );
}
