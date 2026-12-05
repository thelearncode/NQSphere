"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/app-shell/modal";
import { Pill } from "@/components/app-shell/page-parts";
import { Field, FormError } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
import { deleteType, saveType } from "@/lib/helpdesk/actions";
import { GOES_TO, GOES_TO_LABEL, type GoesTo, type HdType, type RoleOption } from "@/lib/helpdesk/types";

// The ticket types of the service, from the gear of the Helpdesk (docs/base-helpdesk.md, point 11): only who sees every
// ticket of the service. Each type says who can choose it and where it goes. A type with tickets is archived, not
// deleted. The list is the common one.

const COLUMNS: ListColumn[] = [
  { key: "name", label: "Type" },
  { key: "who", label: "Who can choose it" },
  { key: "goes", label: "Goes to" },
  { key: "tickets", label: "Tickets", type: "number", align: "right" },
  { key: "state", label: "State" },
];

export function TypesWindow({
  open,
  onClose,
  types,
  roles,
}: {
  open: boolean;
  onClose: () => void;
  types: HdType[];
  roles: RoleOption[];
}) {
  const [editing, setEditing] = useState<HdType | "new" | null>(null);
  const roleName = new Map(roles.map((r) => [r.code, r.name]));

  const rows: ListRow[] = types.map((t) => {
    const who = t.roleCodes.map((c) => roleName.get(c) ?? c);
    return {
      id: t.id,
      onClick: () => setEditing(t),
      cells: {
        name: { value: t.name, show: <span className="font-medium">{t.name}</span> },
        who: { value: who, show: who.join(", "), text: who.join(", ") },
        goes: { value: GOES_TO_LABEL[t.goesTo] },
        tickets: { value: t.tickets },
        state: { value: t.archived ? "Archived" : "Active", show: <Pill tone={t.archived ? "neutral" : "ok"}>{t.archived ? "Archived" : "Active"}</Pill> },
      },
    };
  });

  return (
    <Modal
      open={open}
      onClose={() => {
        setEditing(null);
        onClose();
      }}
      title={editing === null ? "Ticket types" : editing === "new" ? "New type" : editing.name}
      wide
    >
      {editing === null ? (
        <>
          <p className="mb-3 text-[13px] text-nq-ink2">
            The type of a ticket decides where it goes. Nobody chooses the people: their coordinator comes from The Team.
          </p>
          <DataList
            id="types"
            columns={COLUMNS}
            rows={rows}
            empty="No types yet."
            noun={["type", "types"]}
            actions={
              <Button onClick={() => setEditing("new")}>
                <Plus strokeWidth={2} /> New type
              </Button>
            }
          />
        </>
      ) : (
        <TypeForm type={editing === "new" ? null : editing} roles={roles} onDone={() => setEditing(null)} />
      )}
    </Modal>
  );
}

function TypeForm({ type, roles, onDone }: { type: HdType | null; roles: RoleOption[]; onDone: () => void }) {
  const [name, setName] = useState(type?.name ?? "");
  const [picked, setPicked] = useState<string[]>(type?.roleCodes ?? []);
  const [goesTo, setGoesTo] = useState<GoesTo>(type?.goesTo ?? "coordinator");
  const [archived, setArchived] = useState(type?.archived ?? false);
  const action = useAction();

  const toggle = (code: string) => setPicked(picked.includes(code) ? picked.filter((c) => c !== code) : [...picked, code]);

  return (
    <div className="space-y-4">
      <Field label="Name" htmlFor="type-name">
        <Input id="type-name" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
      </Field>
      <div className="space-y-1.5">
        <p className="text-[13px] text-nq-ink2">Who can choose it</p>
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          {roles.map((r) => (
            <label key={r.code} className="flex cursor-pointer items-center gap-2 text-[13px]">
              <input type="checkbox" checked={picked.includes(r.code)} onChange={() => toggle(r.code)} className="size-4 accent-[#185FA5]" />
              {r.name}
            </label>
          ))}
        </div>
      </div>
      <div className="space-y-1.5">
        <p className="text-[13px] text-nq-ink2">Goes to</p>
        {GOES_TO.map((g) => (
          <label key={g.key} className="flex cursor-pointer items-start gap-2.5 text-[13px]">
            <input
              type="radio"
              name="goes-to"
              checked={goesTo === g.key}
              onChange={() => {
                setGoesTo(g.key);
                if (g.key === "nqsphere") setPicked(["SERVICE_ADMIN"]);
              }}
              className="mt-0.5 size-4 accent-[#185FA5]"
            />
            <span>
              <span className="font-medium">{g.label}</span>
              <span className="block text-xs text-nq-ink3">{g.hint}</span>
            </span>
          </label>
        ))}
      </div>
      {type && (
        <label className="flex cursor-pointer items-center gap-2 text-[13px]">
          <input type="checkbox" checked={archived} onChange={(e) => setArchived(e.target.checked)} className="size-4 accent-[#185FA5]" />
          Archived (nobody can choose it; its tickets stay)
        </label>
      )}
      <FormError message={action.error} />
      <div className="flex items-center gap-2 border-t border-nq-line pt-4">
        {type && type.tickets === 0 && (
          <Button type="button" variant="outline" disabled={action.pending} onClick={() => action.run(() => deleteType(type.id), onDone)}>
            Delete
          </Button>
        )}
        <span className="ml-auto flex gap-2">
          <Button type="button" variant="outline" onClick={onDone}>
            Back
          </Button>
          <Button
            type="button"
            disabled={action.pending}
            onClick={() => action.run(() => saveType({ id: type?.id ?? null, name, roleCodes: picked, goesTo, archived }), onDone)}
          >
            Save
          </Button>
        </span>
      </div>
    </div>
  );
}
