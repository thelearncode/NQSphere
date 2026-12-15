"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Answers, FormContent } from "@/lib/forms/types";
import { saveMedication } from "@/lib/medication/actions";
import { momentContent } from "@/lib/medication/model";
import { Field } from "@/components/app-shell/form-parts";
import { FormSheet } from "@/components/forms/form-sheet";
import type { SheetBasics } from "@/components/medication/windows";

// A new medication form: the same paper, open to write (docs/base-medication.md, NQSphere). After saving, the form's
// page asks for the signature.

export function NewMedicationForm({
  design,
  childOptions,
  childId: first,
  initial,
  sheet,
}: {
  design: FormContent;
  childOptions: { id: string; name: string }[];
  childId: string;
  initial: Answers;
  sheet: SheetBasics;
}) {
  const router = useRouter();
  const [childId, setChildId] = useState(first);
  return (
    <div className="max-w-4xl">
      <FormSheet
        kindKey="medication"
        title="Medication Authority Form"
        subtitle="One form for each medicine and period."
        content={momentContent(design, "form")}
        answers={initial}
        links={{}}
        ctx={{ today: sheet.today }}
        serviceId={sheet.serviceId}
        dateFormat={sheet.dateFormat}
        timeZone={sheet.timeZone}
        canEdit
        startEditing
        noPrint
        saveLabel="Save and ask for the signature"
        onSave={async (draft) => {
          const result = await saveMedication(null, childId, draft);
          if (result.error === undefined && result.id) router.push(`/care/medication/${result.id}`);
          return result;
        }}
        onCancel={() => router.push("/care/medication")}
        top={
          <div className="mb-3 max-w-sm">
            <Field label="Child" htmlFor="m-child">
              <select
                id="m-child"
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                value={childId}
                onChange={(e) => setChildId(e.target.value)}
              >
                {childOptions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        }
      />
    </div>
  );
}
