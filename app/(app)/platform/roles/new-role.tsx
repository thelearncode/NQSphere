"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/app-shell/modal";
import { Field, FormError, selectClass, textareaClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { createRole } from "./actions";

export function NewRoleButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus className="size-4" strokeWidth={1.75} />
        New role
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title="New role">
        <NewRoleForm onCancel={() => setOpen(false)} />
      </Modal>
    </>
  );
}

function NewRoleForm({ onCancel }: { onCancel: () => void }) {
  const router = useRouter();
  const { pending, error, run } = useAction();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const f = new FormData(event.currentTarget);
    const get = (n: string) => String(f.get(n) ?? "");
    run(
      () => createRole({ code: get("code"), name: get("name"), scope: get("scope"), description: get("description") }),
      (code) => router.push(`/platform/roles/${code}`),
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3.5">
      <Field label="Name" htmlFor="role-name">
        <Input id="role-name" name="name" required autoComplete="off" placeholder="Senior Educator" />
      </Field>
      <Field label="Code" htmlFor="role-code" hint="Capital letters and _. It can't be changed later.">
        <Input id="role-code" name="code" required autoComplete="off" placeholder="SENIOR_EDUCATOR" />
      </Field>
      <Field label="For" htmlFor="role-scope">
        <select id="role-scope" name="scope" defaultValue="service" className={selectClass}>
          <option value="service">People of a service</option>
          <option value="platform">People of the platform</option>
        </select>
      </Field>
      <Field label="Description" htmlFor="role-description">
        <textarea id="role-description" name="description" className={textareaClass} />
      </Field>
      <FormError message={error} />
      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Creating..." : "Create role"}
        </Button>
      </div>
    </form>
  );
}
