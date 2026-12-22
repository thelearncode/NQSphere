"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Answers, FormContent } from "@/lib/forms/types";
import { saveMedication, signMedication } from "@/lib/medication/actions";
import { momentContent } from "@/lib/medication/model";
import { Field } from "@/components/app-shell/form-parts";
import { FormSheet } from "@/components/forms/form-sheet";
import { AuthoriseBox, type SheetBasics } from "@/components/medication/windows";

// A new medication form: the same paper, open to write (docs/base-medication.md, NQSphere). A parent who can authorise
// medication signs here, under the form, and one Save does both (Irene, 16/12/2026). For anybody else, the form's page
// asks for the signature after saving.

export function NewMedicationForm({
  design,
  childOptions,
  childId: first,
  initial,
  sheet,
  plans,
  planId: askedBy = null,
  backHref = "/care/medication",
}: {
  design: FormContent;
  /** `signer`: the person logged in, when they can sign for that child. */
  childOptions: { id: string; name: string; signer: { contactId: string; name: string } | null }[];
  childId: string;
  initial: Answers;
  sheet: SheetBasics;
  /** The medical condition and support plans of those children. */
  plans: { id: string; childId: string; title: string }[];
  /** Asked by a Medical Conditions plan: the form is saved as part of it. */
  planId?: string | null;
  /** Where Cancel goes. */
  backHref?: string;
}) {
  const router = useRouter();
  const [childId, setChildId] = useState(first);
  const [image, setImage] = useState<string | null>(null);
  const [planId, setPlanId] = useState(askedBy ?? "");
  const childPlans = plans.filter((p) => p.childId === childId);
  const child = childOptions.find((c) => c.id === childId);
  const signer = child?.signer ?? null;
  return (
    <div>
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
        saveLabel={signer ? "Save and sign" : "Save"}
        beforeSave={signer && <AuthoriseBox signer={signer} childName={child?.name ?? ""} onChange={setImage} />}
        onSave={async (draft) => {
          if (signer && !image) return { error: "Sign the form before saving." };
          const result = await saveMedication(null, childId, draft, planId || null);
          if (result.error !== undefined || !result.id) return result;
          // Saved. If the signature fails, the form is there and can be signed from its page.
          const signed = signer ? await signMedication(result.id, signer.contactId, image) : null;
          // Asked by a plan: back to the plan (Irene, 22/12/2026: "que le vuelva"), unless the signature still has to be tried.
          const failed = signed && signed.error !== undefined;
          if (askedBy && !failed) router.push(backHref);
          else router.push(`/care/medication/${result.id}${failed ? `?do=sign${askedBy ? "&from=plan" : ""}` : ""}`);
          return result;
        }}
        onCancel={() => router.push(backHref)}
        top={
          <div className="mb-3 max-w-sm space-y-3">
            <Field label="Child" htmlFor="m-child">
              <select
                id="m-child"
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                value={childId}
                onChange={(e) => {
                  setChildId(e.target.value);
                  setPlanId("");
                }}
              >
                {childOptions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
            {childPlans.length > 0 && (
              <Field label="Plan it belongs to (optional)" htmlFor="m-plan">
                <select
                  id="m-plan"
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  value={planId}
                  onChange={(e) => setPlanId(e.target.value)}
                >
                  <option value="">None</option>
                  {childPlans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </Field>
            )}
          </div>
        }
      />
    </div>
  );
}
