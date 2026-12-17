"use client";

import { useState } from "react";
import { saveMedicationSettings } from "@/lib/medication/actions";
import { SettingsGear } from "@/components/app-shell/settings-gear";
import { FormError } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { Button } from "@/components/ui/button";

// The wheel of Care > Medication: what the service decides for all its educators (Irene, 16/12/2026).

export function MedicationSettings({ allowVerbal }: { allowVerbal: boolean }) {
  return (
    <SettingsGear title="Medication settings">
      {(close) => <SettingsForm allowVerbal={allowVerbal} close={close} />}
    </SettingsGear>
  );
}

function SettingsForm({ allowVerbal, close }: { allowVerbal: boolean; close: () => void }) {
  const [verbal, setVerbal] = useState(allowVerbal);
  const save = useAction();
  return (
    <div className="space-y-4">
      <label className="flex cursor-pointer items-start gap-2.5 text-sm">
        <input
          type="checkbox"
          checked={verbal}
          onChange={(e) => setVerbal(e.target.checked)}
          className="mt-0.5 size-4 shrink-0 accent-nq-acc"
        />
        <span>
          <b className="font-medium">Accept a verbal authorisation in an emergency</b>
          <span className="block text-xs text-nq-ink3">
            The educator can record a phone permission from a parent (or a doctor or 000) when nobody can sign, and give
            the medicine. The parents get a written notice and sign the form later. It applies to every educator of the
            service.
          </span>
        </span>
      </label>
      <FormError message={save.error} />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" disabled={save.pending} onClick={close}>
          Cancel
        </Button>
        <Button type="button" disabled={save.pending} onClick={() => save.run(() => saveMedicationSettings(verbal), close)}>
          {save.pending ? "Saving..." : "Save"}
        </Button>
      </div>
    </div>
  );
}
