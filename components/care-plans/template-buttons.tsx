"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Archive, Copy, Pencil, Plus, RotateCcw } from "lucide-react";
import { archiveTemplate, createTemplate, duplicateTemplate, startTemplate } from "@/lib/care-plans/template-actions";
import { Field, FormError, selectClass } from "@/components/app-shell/form-parts";
import { Modal } from "@/components/app-shell/modal";
import { useAction } from "@/components/app-shell/use-action";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// The buttons of the lists of templates (Master Data -> Forms for a service, Platform -> Forms for Irene). `editor` is the
// page that edits one template: `${editor}/${id}`.

/** "New template": a name and what it is for; it opens the editor. */
export function NewTemplateButton({ kindKey, kinds, editor }: { kindKey?: string; /** Several kinds of plan have templates: choose the one it is for. */ kinds?: { key: string; label: string }[]; editor: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [forKind, setForKind] = useState(kindKey ?? kinds?.[0]?.key ?? "");
  const { pending, error, run } = useAction();
  return (
    <>
      <Button type="button" size="sm" onClick={() => setOpen(true)}>
        <Plus className="size-4" strokeWidth={1.75} /> New template
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title="New template">
        <div className="space-y-3.5">
          {kinds && kinds.length > 1 && (
            <Field label="Plan it is for" htmlFor="nt-kind">
              <select id="nt-kind" value={forKind} onChange={(e) => setForKind(e.target.value)} className={selectClass}>
                {kinds.map((k) => (
                  <option key={k.key} value={k.key}>
                    {k.label}
                  </option>
                ))}
              </select>
            </Field>
          )}
          <Field label="Name" htmlFor="nt-name">
            <Input id="nt-name" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="What it is for" htmlFor="nt-desc" hint="Who creates a plan reads it when choosing.">
            <Input id="nt-desc" value={description} maxLength={300} onChange={(e) => setDescription(e.target.value)} />
          </Field>
          <FormError message={error} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={pending}
              onClick={() =>
                run(async () => {
                  const r = await createTemplate(forKind, name, description);
                  if (r.id) router.push(`${editor}/${r.id}`);
                  return r;
                })
              }
            >
              Create and edit
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}

/** The name of a template in the Forms list: it opens the editor like "Edit" (a template of the code or the base first gets its copy). */
export function OpenTemplateLink({ kindKey, templateKey, id, editor, label }: { kindKey: string; templateKey: string; id?: string; editor: string; label: string }) {
  const router = useRouter();
  const { pending, error, run } = useAction();
  return (
    <span>
      <button
        type="button"
        disabled={pending}
        className="text-left font-medium hover:underline"
        onClick={() =>
          id
            ? router.push(`${editor}/${id}`)
            : run(async () => {
                const r = await startTemplate(kindKey, templateKey);
                if (r.id) router.push(`${editor}/${r.id}`);
                return r;
              })
        }
      >
        {label}
      </button>
      {error && <span className="ml-2 text-xs text-nq-bad">{error}</span>}
    </span>
  );
}

/** "Edit": opens the editor; a template of the code or of the base first gets its own copy (a draft). */
export function EditTemplateButton({ kindKey, templateKey, id, editor }: { kindKey: string; templateKey: string; id?: string; editor: string }) {
  const router = useRouter();
  const { pending, error, run } = useAction();
  return (
    <span className="inline-flex items-center gap-2">
      {error && <span className="text-xs text-nq-bad">{error}</span>}
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={pending}
        onClick={() =>
          id
            ? router.push(`${editor}/${id}`)
            : run(async () => {
                const r = await startTemplate(kindKey, templateKey);
                if (r.id) router.push(`${editor}/${r.id}`);
                return r;
              })
        }
      >
        <Pencil className="size-4" strokeWidth={1.75} /> Edit
      </Button>
    </span>
  );
}

export function ArchiveTemplateButton({ kindKey, templateKey, archived }: { kindKey: string; templateKey: string; archived: boolean }) {
  const { pending, error, run } = useAction();
  return (
    <span className="inline-flex items-center gap-2">
      {error && <span className="text-xs text-nq-bad">{error}</span>}
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="w-8 px-0"
        title={archived ? "Restore" : "Archive"}
        aria-label={archived ? "Restore" : "Archive"}
        disabled={pending}
        onClick={() => run(() => archiveTemplate(kindKey, templateKey, !archived))}
      >
        {archived ? <RotateCcw className="size-4" strokeWidth={1.75} /> : <Archive className="size-4" strokeWidth={1.75} />}
      </Button>
    </span>
  );
}

/** Irene: a copy of a template for a service, to adapt before publishing it. */
export function DuplicateTemplateButton({
  kindKey,
  templateKey,
  name,
  services,
  editor,
}: {
  kindKey: string;
  templateKey: string;
  name: string;
  services: { value: string; label: string }[];
  editor: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [serviceId, setServiceId] = useState("");
  const { pending, error, run } = useAction();
  return (
    <>
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="w-8 px-0"
        title="Duplicate for a service"
        aria-label="Duplicate for a service"
        disabled={services.length === 0}
        onClick={() => setOpen(true)}
      >
        <Copy className="size-4" strokeWidth={1.75} />
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title={`${name}: copy for a service`}>
        <div className="space-y-3.5">
          <p className="text-[13px] text-nq-ink2">
            The service keeps using the base until you publish its copy. After that the copy is the service&apos;s: its admin changes it.
          </p>
          <Field label="Service" htmlFor="dt-service">
            <select id="dt-service" value={serviceId} onChange={(e) => setServiceId(e.target.value)} className={selectClass}>
              <option value="">Choose...</option>
              {services.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </Field>
          <FormError message={error} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={pending || !serviceId}
              onClick={() =>
                run(async () => {
                  const r = await duplicateTemplate(kindKey, templateKey, serviceId);
                  if (r.id) router.push(`${editor}/${r.id}`);
                  return r;
                })
              }
            >
              Create the copy
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
