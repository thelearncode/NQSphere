"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/app-shell/page-parts";
import { Field, FormError, Notice, selectClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { archivePerson, reactivatePerson, setUserRoles, updatePerson } from "@/lib/people/actions";
import type { ActionResult } from "@/lib/action-result";
import type { Option, UserStatus } from "@/lib/people/types";

type Details = { fullName: string; phone: string; serviceId: string | null };

type Roles = {
  options: Option[];
  current: string[];
  /** Who can't give roles, or the person themself: the boxes are only shown. */
  readOnly: boolean;
  note?: string;
};

/**
 * Name, phone, service and roles of a person, in one panel with one Save (Irene, 05/12/2026: two panels with two saves
 * were a waste of space). The email is their login: it is not changed here. services null: the service is not shown
 * (The Team: everybody is of the same service). readOnly: name and phone only shown. Roles: only roles of their kind
 * (service or platform), as boxes to tick; they have their own readOnly (who can give roles, and nobody their own).
 */
export function PersonDetails({
  userId,
  initial,
  services,
  readOnly = false,
  roles,
}: {
  userId: string;
  initial: Details;
  services: Option[] | null;
  readOnly?: boolean;
  roles: Roles;
}) {
  const [v, setV] = useState<Details>(initial);
  const [selected, setSelected] = useState<Set<string>>(() => new Set(roles.current));
  const [notice, setNotice] = useState<string | null>(null);
  const { pending, error, run } = useAction();
  const detailsDirty =
    !readOnly && (v.fullName !== initial.fullName || v.phone !== initial.phone || v.serviceId !== initial.serviceId);
  const rolesDirty =
    !roles.readOnly && (selected.size !== roles.current.length || roles.current.some((c) => !selected.has(c)));
  const dirty = detailsDirty || rolesDirty;
  const editable = !readOnly || !roles.readOnly;

  const toggle = (code: string, on: boolean) => {
    const next = new Set(selected);
    if (on) next.add(code);
    else next.delete(code);
    setSelected(next);
  };

  // Only what changed is sent: the details first, and the roles only once the details are saved.
  const save = async (): Promise<ActionResult> => {
    if (detailsDirty) {
      const saved = await updatePerson(userId, v);
      if (saved.error !== undefined || !rolesDirty) return saved;
    }
    const savedRoles = await setUserRoles(userId, [...selected]);
    return savedRoles.error !== undefined ? savedRoles : { ok: "Saved." };
  };

  return (
    <>
      <Notice message={notice} onClose={() => setNotice(null)} />
      <Panel className="space-y-3.5">
        <div className={services ? "grid gap-3 sm:grid-cols-3" : "grid gap-3 sm:grid-cols-2"}>
          <Field label="Full name" htmlFor="person-name">
            <Input
              id="person-name"
              value={v.fullName}
              readOnly={readOnly}
              onChange={(e) => setV({ ...v, fullName: e.target.value })}
            />
          </Field>
          <Field label="Phone" htmlFor="person-phone">
            <Input
              id="person-phone"
              value={v.phone}
              readOnly={readOnly}
              onChange={(e) => setV({ ...v, phone: e.target.value })}
            />
          </Field>
          {services && (
            <Field label="Service" htmlFor="person-service">
              {v.serviceId === null ? (
                <Input id="person-service" value="Platform" readOnly disabled />
              ) : (
                <select
                  id="person-service"
                  value={v.serviceId}
                  onChange={(e) => setV({ ...v, serviceId: e.target.value })}
                  className={selectClass}
                >
                  {services.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              )}
            </Field>
          )}
        </div>
        {/* The roles and the buttons on one line (Irene, 05/12/2026: no extra space for nothing). */}
        <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
          <fieldset className="min-w-0 flex-1">
            <legend className="mb-1.5 block text-[13px] text-nq-ink2">Roles</legend>
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              {roles.options.map((r) => (
                <label key={r.value} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="size-4 accent-[#185FA5]"
                    checked={selected.has(r.value)}
                    disabled={roles.readOnly}
                    onChange={(e) => toggle(r.value, e.target.checked)}
                  />
                  {r.label}
                </label>
              ))}
            </div>
            {roles.note && <p className="mt-2 text-xs text-nq-ink3">{roles.note}</p>}
          </fieldset>
          {editable && (
            <div className="ml-auto flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={!dirty || pending}
                onClick={() => {
                  setV(initial);
                  setSelected(new Set(roles.current));
                }}
              >
                Undo changes
              </Button>
              <Button type="button" disabled={!dirty || pending} onClick={() => run(save, setNotice)}>
                {pending ? "Saving..." : "Save"}
              </Button>
            </div>
          )}
        </div>
        <FormError message={error} />
      </Panel>
    </>
  );
}

/** Archive (no codes, login blocked, nothing deleted) or reactivate. */
export function PersonStatus({ userId, status }: { userId: string; status: UserStatus }) {
  const [notice, setNotice] = useState<string | null>(null);
  const { pending, error, run } = useAction();
  const archived = status === "archived";

  return (
    <>
      <Notice message={notice} onClose={() => setNotice(null)} />
      <Panel className="flex flex-wrap items-center gap-3">
        <p className="flex-1 text-sm text-nq-ink2">
          {archived
            ? "Archived: they can't log in and have no codes. Their data is kept."
            : "Archive this person when they leave: they can't log in any more and nothing is deleted."}
        </p>
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={() => {
            if (!archived && !window.confirm("Archive this person? They won't be able to log in.")) return;
            run(() => (archived ? reactivatePerson(userId) : archivePerson(userId)), setNotice);
          }}
        >
          {pending ? "Saving..." : archived ? "Reactivate" : "Archive"}
        </Button>
        <div className="w-full empty:hidden">
          <FormError message={error} />
        </div>
      </Panel>
    </>
  );
}
