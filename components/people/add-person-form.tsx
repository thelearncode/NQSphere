"use client";

import type { FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FormError, selectClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { addPerson } from "@/lib/people/actions";
import type { Option } from "@/lib/people/types";

/**
 * Adding a new person (inside a Modal): name, email and role, and "Save". It sends nothing: the invitation goes later,
 * from the file of the person or from the list (Irene, 18/12/2026). Used in Platform -> Users (any service and role), on
 * the page of a service (that service, role Service Admin) and in The Team (no service: always the team's own; team
 * roles). With a single option, the list comes already chosen.
 */
export function AddPersonForm({
  services,
  roles,
  onCancel,
  onSaved,
}: {
  /** null: no choice of service (The Team: the person goes to the service of who invites). */
  services: Option[] | null;
  roles: Option[];
  onCancel: () => void;
  /** `id`: the person just added, to open their file. */
  onSaved: (message: string, id: string | null) => void;
}) {
  const { pending, error, run } = useAction();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    let id: string | null = null;
    run(
      async () => {
        const result = await addPerson(formData);
        id = result.id ?? null;
        return result;
      },
      (message) => onSaved(message, id),
    );
  }

  const only = (list: Option[]) => (list.length === 1 ? list[0].value : "");

  return (
    <form onSubmit={submit} className="space-y-3.5">
      <p className="text-[13px] text-nq-ink3">
        Nothing is sent now. Set up what they need, then send the invitation from their file or from the list. Until they open it, they can&apos;t see anything.
      </p>
      <Field label="Full name" htmlFor="invite-name">
        <Input id="invite-name" name="fullName" required autoComplete="off" />
      </Field>
      <Field label="Email" htmlFor="invite-email">
        <Input id="invite-email" name="email" type="email" required autoComplete="off" />
      </Field>
      {services && (
        <Field label="Service" htmlFor="invite-service">
          <select id="invite-service" name="serviceId" required defaultValue={only(services)} className={selectClass}>
            <option value="" disabled>
              Choose...
            </option>
            {services.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </Field>
      )}
      <Field label="Role" htmlFor="invite-role">
        <select id="invite-role" name="roleCode" required defaultValue={only(roles)} className={selectClass}>
          <option value="" disabled>
            Choose...
          </option>
          {roles.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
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
          {pending ? "Saving..." : "Save"}
        </Button>
      </div>
    </form>
  );
}
