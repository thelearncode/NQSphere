"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/app-shell/page-parts";
import { Field, FormError, Notice, selectClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { DATE_FORMATS } from "@/lib/date-format";
import { updateMyProfile } from "./actions";

type Values = { fullName: string; phone: string; dateFormat: string };

export function ProfileForm({ initial }: { initial: Values }) {
  const [v, setV] = useState<Values>(initial);
  const [notice, setNotice] = useState<string | null>(null);
  const { pending, error, run } = useAction();
  const dirty = v.fullName !== initial.fullName || v.phone !== initial.phone || v.dateFormat !== initial.dateFormat;

  return (
    <>
      <Notice message={notice} onClose={() => setNotice(null)} />
      <Panel className="space-y-3.5">
        <Field label="Full name" htmlFor="profile-name">
          <Input id="profile-name" value={v.fullName} onChange={(e) => setV({ ...v, fullName: e.target.value })} />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Phone" htmlFor="profile-phone">
            <Input id="profile-phone" value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} />
          </Field>
          <Field label="Dates" htmlFor="profile-date" hint="How dates are shown to you.">
            <select
              id="profile-date"
              value={v.dateFormat}
              onChange={(e) => setV({ ...v, dateFormat: e.target.value })}
              className={selectClass}
            >
              {DATE_FORMATS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.example}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <FormError message={error} />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" disabled={!dirty || pending} onClick={() => setV(initial)}>
            Undo changes
          </Button>
          <Button type="button" disabled={!dirty || pending} onClick={() => run(() => updateMyProfile(v), setNotice)}>
            {pending ? "Saving..." : "Save"}
          </Button>
        </div>
      </Panel>
    </>
  );
}
