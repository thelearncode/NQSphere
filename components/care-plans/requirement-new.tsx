"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { saveRequirement } from "@/lib/care-plans/requirement-actions";
import type { RequirementChild } from "@/lib/care-plans/requirement-people";
import { formatDate, type DateFormat } from "@/lib/date-format";
import { RENEWAL_FIELD, reviewDayAfter } from "@/lib/care-plans/model";
import type { Answers, FormContent } from "@/lib/forms/types";
import { BackLink, PageTitle, Panel } from "@/components/app-shell/page-parts";
import { selectClass } from "@/components/app-shell/form-parts";
import { later, SignatureTable, type SignatureRow } from "@/components/care-plans/signature-table";
import { FormSheet } from "@/components/forms/form-sheet";
import { SignatureBox } from "@/components/signature/signature-box";

// A new Parent Requirement or a renewal (docs/base-parent-requirements.md; Irene, 16/12/2026): the sheet, to write.
// Who writes it signs it in their row and it is sent: no drafts and no other button. The coordinator only writes it.

export type RequirementSheetBasics = { serviceId: string; serviceName: string; dateFormat: DateFormat; timeZone: string; today: string };

const first = (name: string) => name.split(" ")[0];

export function RequirementNewForm({
  href,
  frameKind,
  frame,
  childList,
  childId: initialChild,
  renewing,
  me,
  sheet,
}: {
  href: string;
  frameKind: string;
  frame: FormContent;
  childList: (RequirementChild & { born: string | null })[];
  childId: string;
  renewing: { id: string; answers: Answers; parentContactId: string | null; educatorId: string | null } | null;
  me: { id: string; name: string };
  sheet: RequirementSheetBasics;
}) {
  const router = useRouter();
  const [childId, setChildId] = useState(initialChild);
  const [educatorId, setEducatorId] = useState(renewing?.educatorId ?? "");
  const [parentId, setParentId] = useState(renewing?.parentContactId ?? "");
  const [image, setImage] = useState<string | null>(null);

  const child = childList.find((c) => c.id === childId);
  const access = child?.access ?? childList[0]?.access ?? "view";
  const parentWrites = access === "parent";
  const coordinator = access === "edit";
  const withAccount = child?.parents.filter((p) => p.hasLogin) ?? [];
  const parent = withAccount.find((p) => p.contactId === parentId) ?? withAccount[0];
  const educator = access === "view" ? child?.educators.find((e) => e.id === me.id) : (child?.educators.find((e) => e.id === educatorId) ?? child?.educators[0]);

  const parentLabel = parentWrites ? me.name : parent ? `${parent.name} (${parent.relationship.toLowerCase()})` : "The parent";
  const educatorLabel = `${educator?.name ?? "The educator"} (educator)`;
  const sendTo = parentWrites ? (educator ? first(educator.name) : "the educator") : parent ? first(parent.name) : "the parent";
  const box = <SignatureBox onChange={setImage} label="Sign here with your finger or mouse" />;

  const rows: SignatureRow[] = coordinator
    ? [
        { who: parentLabel, cell: later("Signs first") },
        { who: educatorLabel, cell: later(`Signs after ${sendTo}`) },
      ]
    : parentWrites
      ? [
          { who: parentLabel, note: "You wrote it: sign to send it", cell: box, pad: true },
          { who: educatorLabel, cell: later("Signs after you") },
        ]
      : [
          { who: educatorLabel, note: "You wrote it: sign to send it", cell: box, pad: true },
          { who: parentLabel, cell: later("Signs after you") },
        ];
  if (frame.plan?.serviceSigns) rows.push({ who: "Coordinator", cell: later("Signs last") });

  const row = "grid items-center gap-2 py-1.5 sm:grid-cols-[180px_1fr]";
  return (
    <>
      <BackLink href={href} label="Parent Requirements" />
      <PageTitle
        title={renewing ? "New copy" : "New requirement"}
        subtitle={
          coordinator
            ? "Write what the family told you and choose the educator. The family reads it, can change it, and signs; then the educator signs."
            : parentWrites
              ? "Tell the educator what you need. You sign it now; the educator reads it and signs."
              : renewing
                ? "The same answers as before. Change what is different, then sign: the parent reads it and signs. The signed one stays in force until then and is archived."
                : "Write what the family told you and sign. The family reads it, can change it, and signs."
        }
      />
      {childList.length === 0 ? (
        <Panel>
          <p className="text-[13px] text-nq-ink2">There is no child to write it for.</p>
        </Panel>
      ) : (
        <div>
          <Panel className="mb-4 text-[13px]">
            <div className={row}>
              <label htmlFor="req-child" className="text-nq-ink2">
                Child <span className="text-nq-bad">*</span>
              </label>
              <select
                id="req-child"
                className={`${selectClass} max-w-xs`}
                value={childId}
                disabled={Boolean(renewing)}
                onChange={(e) => {
                  setChildId(e.target.value);
                  setEducatorId("");
                  setParentId("");
                }}
              >
                <option value="">Choose a child</option>
                {childList.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            {child && (
              <div className={row}>
                <span className="text-nq-ink2">Educator</span>
                {!coordinator && !parentWrites ? (
                  <span>{me.name}</span>
                ) : child.educators.length > 1 ? (
                  <select aria-label="Educator" className={`${selectClass} max-w-xs`} value={educator?.id ?? ""} onChange={(e) => setEducatorId(e.target.value)}>
                    {child.educators.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span>{educator?.name ?? "This child has no educator yet."}</span>
                )}
              </div>
            )}
            {child && !parentWrites && (
              <div className={row}>
                <span className="text-nq-ink2">
                  Send it to <span className="text-nq-bad">*</span>
                </span>
                <span className="flex flex-wrap gap-x-5 gap-y-1.5">
                  {child.parents.map((p) => (
                    <label key={p.contactId} className={`flex items-center gap-1.5 ${p.hasLogin ? "" : "text-nq-ink3"}`}>
                      <input
                        type="radio"
                        name="req-parent"
                        className="accent-nq-acc"
                        disabled={!p.hasLogin}
                        checked={parent?.contactId === p.contactId}
                        onChange={() => setParentId(p.contactId)}
                      />
                      {p.name} ({p.relationship.toLowerCase()}){!p.hasLogin && " · not in the app"}
                    </label>
                  ))}
                  {withAccount.length === 0 && (
                    <span className="w-full text-xs text-nq-bad">No parent is in the app yet, so it cannot be sent: invite one from the child&apos;s file.</span>
                  )}
                </span>
              </div>
            )}
          </Panel>
          {child && (
            <FormSheet
              kindKey={frameKind}
              title="Parent Requirement Acknowledgement"
              subtitle={`${sheet.serviceName} · ${child.name}${child.born ? ` · born ${child.born}` : ""}`}
              content={frame}
              // The renewal date comes proposed and can be changed (Irene, 22/12/2026).
              answers={{ ...renewing?.answers, [RENEWAL_FIELD]: reviewDayAfter(sheet.today, frame.plan?.reviewMonths ?? 12) }}
              created={formatDate(sheet.today, sheet.dateFormat, sheet.timeZone)}
              lockedFields={parentWrites ? [RENEWAL_FIELD] : undefined}
              links={{}}
              ctx={{ today: sheet.today }}
              serviceId={sheet.serviceId}
              dateFormat={sheet.dateFormat}
              timeZone={sheet.timeZone}
              canEdit
              startEditing
              noPrint
              signatures={() => <SignatureTable rows={rows} />}
              saveLabel={coordinator ? `Send to ${sendTo}` : `Sign and send to ${sendTo}`}
              onCancel={() => router.push(href)}
              onSave={async (draft) => {
                const result = await saveRequirement({
                  childId: child.id,
                  parentContactId: parent?.contactId,
                  educatorId: educator?.id,
                  replacesId: renewing?.id,
                  answers: draft,
                  signature: image,
                });
                if (result.error === undefined && result.id) router.push(`${href}/${result.id}`);
                return result;
              }}
            />
          )}
        </div>
      )}
    </>
  );
}
