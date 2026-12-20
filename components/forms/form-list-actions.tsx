"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Copy, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FormError, selectClass } from "@/components/app-shell/form-parts";
import { Modal } from "@/components/app-shell/modal";
import { useAction } from "@/components/app-shell/use-action";
import { createBase, deleteUnpublished, duplicateForService, publishAllBases } from "@/lib/forms/design-actions";

type Option = { value: string; label: string };

/** Platform -> Forms: start the base of a kind (from the Standard design) and open it. */
export function CreateBaseButton({ kindKey }: { kindKey: string }) {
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
          run(async () => {
            const r = await createBase(kindKey);
            if (r.id) router.push(`/platform/forms/${r.id}`);
            return r;
          })
        }
      >
        <Plus className="size-4" strokeWidth={1.75} /> Create the base
      </Button>
    </span>
  );
}

/** Platform -> Forms: a copy of the base for one service, to adapt it before publishing it. */
export function DuplicateButton({ kindKey, kindLabel, services }: { kindKey: string; kindLabel: string; services: Option[] }) {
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
      <Modal open={open} onClose={() => setOpen(false)} title={`${kindLabel}: copy for a service`}>
        <div className="space-y-3.5">
          <p className="text-[13px] text-nq-ink2">
            The service keeps using the base until you publish its copy. After that the copy is the service&apos;s: its
            admin changes it.
          </p>
          <Field label="Service" htmlFor="dup-service">
            <select id="dup-service" value={serviceId} onChange={(e) => setServiceId(e.target.value)} className={selectClass}>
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
                  const r = await duplicateForService(kindKey, serviceId);
                  if (r.id) router.push(`/platform/forms/${r.id}`);
                  return r;
                })
              }
            >
              {pending ? "Creating..." : "Create the copy"}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}

/** Delete a design never published (it is used by nobody). */
export function DeleteUnpublishedButton({ id, what }: { id: string; what: string }) {
  const [open, setOpen] = useState(false);
  const { pending, error, run } = useAction();
  return (
    <>
      <button
        type="button"
        aria-label={`Delete ${what}`}
        title="Delete"
        onClick={() => setOpen(true)}
        className="rounded p-1 text-nq-ink3 hover:bg-nq-hover hover:text-nq-bad"
      >
        <Trash2 className="size-4" strokeWidth={1.75} />
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Delete this form?">
        <div className="space-y-3">
          <p className="text-sm text-nq-ink2">{what}: it has never been published, nobody uses it.</p>
          <FormError message={error} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" disabled={pending} onClick={() => run(() => deleteUnpublished(id), () => setOpen(false))}>
              Delete
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}

/** Platform -> Forms: publish at once the base of every kind that has none (Irene, 19/12/2026). */
export function PublishAllButton({ count }: { count: number }) {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const { pending, error, run } = useAction();
  if (count === 0 && !done) return null;
  return (
    <>
      <Button type="button" size="sm" variant="outline" onClick={() => setOpen(true)}>
        {`Publish all Standard designs (${count})`}
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Publish every form">
        <div className="space-y-3">
          <p className="text-sm text-nq-ink2">
            Creates and publishes the base of the {count} forms that have none, exactly as the Standard design is today.
            Services keep using it, and you can still edit any base or duplicate it for a service.
          </p>
          <p className="text-sm text-nq-ink2">
            From then on a published form is what services use: what is added later to the Standard design in the code does
            not reach a published one by itself.
          </p>
          <FormError message={error} />
          {done && <p className="text-sm text-nq-ok">{done}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              {done ? "Close" : "Cancel"}
            </Button>
            <Button type="button" disabled={pending || Boolean(done)} onClick={() => run(publishAllBases, setDone)}>
              {pending ? "Publishing..." : "Publish all"}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
