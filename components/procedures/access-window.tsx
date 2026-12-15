"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/app-shell/modal";
import { FormError } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { setProcedureRoles } from "@/lib/procedures/actions";
import type { RoleOption } from "@/lib/procedures/read";

// "Who can see it" (Irene, 09/12/2026): the same ticks in the list, on the page of a procedure and in its editor.

export function RoleTicks({
  options,
  value,
  onChange,
  disabled,
}: {
  options: RoleOption[];
  value: string[];
  onChange: (next: string[]) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-2">
      {options.map((r) => (
        <label key={r.code} className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4 accent-[#185FA5]"
            disabled={disabled}
            checked={value.includes(r.code)}
            onChange={(e) => onChange(e.target.checked ? [...value, r.code] : value.filter((c) => c !== r.code))}
          />
          {r.name}
        </label>
      ))}
    </div>
  );
}

export const roleNames = (options: RoleOption[], codes: string[]) => options.filter((r) => codes.includes(r.code)).map((r) => r.name);

type Target = { serviceId?: string; id: string | null; appKey: string | null; title: string; area: string; roles: string[] };

/** The window that changes who sees one procedure, at once (no new version). */
export function AccessWindow({ target, options, onClose }: { target: Target | null; options: RoleOption[]; onClose: () => void }) {
  return (
    <Modal open={target !== null} onClose={onClose} title="Who can see it">
      {target && <Access target={target} options={options} onClose={onClose} />}
    </Modal>
  );
}

function Access({ target, options, onClose }: { target: Target; options: RoleOption[]; onClose: () => void }) {
  const [roles, setRoles] = useState(target.roles);
  const { pending, error, run } = useAction();
  return (
    <div className="space-y-3">
      <p className="text-sm font-medium">{target.title}</p>
      <RoleTicks options={options} value={roles} onChange={setRoles} />
      <p className="text-xs text-nq-ink3">The team only sees it once it is published. This makes no new version.</p>
      <FormError message={error} />
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button disabled={pending} onClick={() => run(() => setProcedureRoles({ ...target, roles }), onClose)}>
          Save
        </Button>
      </div>
    </div>
  );
}

/** The roles as text with a pencil, for the lists. */
export function AccessCell({ names, onEdit }: { names: string[]; onEdit: () => void }) {
  return (
    <button
      type="button"
      className="inline-flex items-center gap-1.5 text-left hover:text-nq-acc"
      aria-label="Who can see it"
      onClick={(e) => {
        e.stopPropagation();
        onEdit();
      }}
    >
      <span>{names.join(", ") || "Nobody"}</span>
      <Pencil className="size-3.5 shrink-0 text-nq-acc" strokeWidth={1.75} />
    </button>
  );
}
