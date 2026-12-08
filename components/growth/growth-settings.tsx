"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FormError, textareaClass } from "@/components/app-shell/form-parts";
import { SettingsGear } from "@/components/app-shell/settings-gear";
import { useAction } from "@/components/app-shell/use-action";
import { CHECK_IN_MONTHS, type ServiceValues } from "@/lib/growth/flow";
import { BASE_MESSAGE, MESSAGE_LIMITS, PLACEHOLDERS } from "@/lib/growth/feedback";
import { saveGrowthSettings } from "@/lib/growth/flow-actions";

// The wheel of People > Growth Plans (Irene, 08/12/2026: the service itself decides how often a check-in is due). Also its
// message to the parents, that before only Irene could write.

export function GrowthSettings(values: ServiceValues) {
  return (
    <SettingsGear title="Growth Plan settings">
      {(close) => <SettingsForm values={values} close={close} />}
    </SettingsGear>
  );
}

/** Drawn only while the window is open, so it always starts from what is saved. */
function SettingsForm({ values, close }: { values: ServiceValues; close: () => void }) {
  const [months, setMonths] = useState(String(values.checkInMonths));
  const [subject, setSubject] = useState(values.familyMessage?.subject ?? "");
  const [body, setBody] = useState(values.familyMessage?.body ?? "");
  const save = useAction();

  return (
    <div className="space-y-4">
      <Field
        label="A check-in is due every (months)"
        htmlFor="growth-months"
        hint="Counted from the last check-in held, or from the day the plan was agreed. It applies to every open plan."
      >
        <Input
          id="growth-months"
          type="number"
          min={CHECK_IN_MONTHS.min}
          max={CHECK_IN_MONTHS.max}
          value={months}
          onChange={(e) => setMonths(e.target.value)}
          className="w-24 bg-white"
        />
      </Field>
      <div className="space-y-2 border-t border-nq-line pt-4">
        <p className="font-medium">Message to the parents (Family feedback)</p>
        <p className="text-xs text-nq-ink3">
          The coordinators can start from it when they ask the parents. Leave both empty to use only the one of
          NQSphere. You can use {PLACEHOLDERS.join(", ")}. The link and the sentence about who sees the answers are
          always added.
        </p>
        <Input
          aria-label="Subject of the message to the parents"
          placeholder={BASE_MESSAGE.subject}
          value={subject}
          maxLength={MESSAGE_LIMITS.subject}
          onChange={(e) => setSubject(e.target.value)}
          className="bg-white"
        />
        <textarea
          aria-label="Text of the message to the parents"
          placeholder={BASE_MESSAGE.body}
          value={body}
          maxLength={MESSAGE_LIMITS.body}
          onChange={(e) => setBody(e.target.value)}
          className={`${textareaClass} min-h-[150px]`}
        />
      </div>
      <FormError message={save.error} />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" disabled={save.pending} onClick={close}>
          Cancel
        </Button>
        <Button
          type="button"
          disabled={save.pending}
          onClick={() =>
            save.run(
              () => saveGrowthSettings({ checkInMonths: Number(months), familyMessage: { subject, body } }),
              close,
            )
          }
        >
          {save.pending ? "Saving..." : "Save"}
        </Button>
      </div>
    </div>
  );
}
