"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/app-shell/page-parts";
import { Field, FormError, Notice, selectClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { AddressFields, type AddressValue } from "@/components/address-fields";
import { AU_TIME_ZONES } from "@/lib/time-zones";
import { saveService, type ServiceInput } from "../actions";

/** The data of a service: name, business for invoices, address, contact, time zone and status. */
export function ServiceEditor({ id, initial }: { id: string; initial: ServiceInput }) {
  const [v, setV] = useState<ServiceInput>(initial);
  const [notice, setNotice] = useState<string | null>(null);
  const { pending, error, run } = useAction();

  const dirty = (Object.keys(initial) as (keyof ServiceInput)[]).some((k) => v[k] !== initial[k]);
  const set = (field: keyof ServiceInput, value: string) => setV({ ...v, [field]: value });
  const address: AddressValue = {
    line1: v.line1,
    suburb: v.suburb,
    state: v.state,
    postcode: v.postcode,
    source: v.addressSource,
    sourceId: v.addressSourceId,
  };

  return (
    <>
      <Notice message={notice} onClose={() => setNotice(null)} />
      <Panel className="space-y-4">
        <Field label="Name" htmlFor="service-name">
          <Input id="service-name" value={v.name} onChange={(e) => set("name", e.target.value)} />
        </Field>
        {v.abn !== undefined && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Legal business name" htmlFor="service-legal" hint="On its invoices. Empty: the name above.">
              <Input id="service-legal" maxLength={200} value={v.legalName ?? ""} onChange={(e) => set("legalName", e.target.value)} />
            </Field>
            <Field label="ABN" htmlFor="service-abn" hint="11 digits">
              <Input id="service-abn" maxLength={20} value={v.abn} onChange={(e) => set("abn", e.target.value)} />
            </Field>
          </div>
        )}
        <AddressFields
          idPrefix="service"
          value={address}
          onChange={(a) =>
            setV({
              ...v,
              line1: a.line1,
              suburb: a.suburb,
              state: a.state,
              postcode: a.postcode,
              addressSource: a.source,
              addressSourceId: a.sourceId,
            })
          }
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Phone" htmlFor="service-phone">
            <Input id="service-phone" value={v.phone} onChange={(e) => set("phone", e.target.value)} />
          </Field>
          <Field label="Email" htmlFor="service-email">
            <Input id="service-email" type="email" value={v.email} onChange={(e) => set("email", e.target.value)} />
          </Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Time zone" htmlFor="service-zone" hint="'Today' and the dates of the service are counted here.">
            <select id="service-zone" value={v.timeZone} onChange={(e) => set("timeZone", e.target.value)} className={selectClass}>
              {AU_TIME_ZONES.map((z) => (
                <option key={z.value} value={z.value}>
                  {z.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Status" htmlFor="service-status" hint="An archived service: its people can't see anything.">
            <select id="service-status" value={v.status} onChange={(e) => set("status", e.target.value)} className={selectClass}>
              <option value="active">Active</option>
              <option value="archived">Archived</option>
            </select>
          </Field>
        </div>
        <FormError message={error} />
        <div className="flex items-center justify-end gap-2">
          {dirty && <span className="mr-auto text-xs text-nq-ink3">Unsaved changes</span>}
          <Button type="button" variant="outline" disabled={!dirty || pending} onClick={() => setV(initial)}>
            Undo changes
          </Button>
          <Button type="button" disabled={!dirty || pending} onClick={() => run(() => saveService(id, v), setNotice)}>
            {pending ? "Saving..." : "Save"}
          </Button>
        </div>
      </Panel>
    </>
  );
}
