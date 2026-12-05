"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/app-shell/modal";
import { Field, FormError, selectClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { AU_TIME_ZONES } from "@/lib/time-zones";
import { createService } from "./actions";

export function NewServiceButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus className="size-4" strokeWidth={1.75} />
        New service
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title="New service">
        <NewServiceForm onCancel={() => setOpen(false)} />
      </Modal>
    </>
  );
}

function NewServiceForm({ onCancel }: { onCancel: () => void }) {
  const router = useRouter();
  const { pending, error, run } = useAction();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const f = new FormData(event.currentTarget);
    const get = (n: string) => String(f.get(n) ?? "");
    run(
      () => createService({ name: get("name"), code: get("code"), timeZone: get("timeZone") }),
      (id) => router.push(`/platform/services/${id}`),
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3.5">
      <p className="text-[13px] text-nq-ink3">The rest of the data, the modules and the service admin go on the next page.</p>
      <Field label="Name" htmlFor="service-name">
        <Input id="service-name" name="name" required autoComplete="off" />
      </Field>
      <Field label="Code" htmlFor="service-code" hint="Small letters and _. It can't be changed later.">
        <Input id="service-code" name="code" required autoComplete="off" placeholder="koolanga" />
      </Field>
      <Field label="Time zone" htmlFor="service-zone">
        <select id="service-zone" name="timeZone" defaultValue="Australia/Perth" className={selectClass}>
          {AU_TIME_ZONES.map((z) => (
            <option key={z.value} value={z.value}>
              {z.label}
            </option>
          ))}
        </select>
      </Field>
      <FormError message={error} />
      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Creating..." : "Create service"}
        </Button>
      </div>
    </form>
  );
}
