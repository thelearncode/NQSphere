"use client";

import { Fragment } from "react";
import { cellWidth, FieldInput, FieldView } from "@/components/forms/form-sheet";
import type { DateFormat } from "@/lib/date-format";
import type { Answers, AnswerValue, FieldDef, FileAnswer } from "@/lib/forms/types";
import { FDC_MAX, ratioOf } from "@/lib/risk/model";
import { cn } from "@/lib/utils";

// The questions of a section of a risk assessment, drawn with the fields of the forms (one look for every form).

export type ViewContext = {
  canEdit: boolean;
  links: Record<string, string>;
  dateFormat: DateFormat;
  timeZone: string;
  uploading: boolean;
};

export function RaFields({
  fields,
  answers,
  onChange,
  view,
  full,
  after,
  children,
}: {
  fields: FieldDef[];
  answers: Record<string, AnswerValue>;
  onChange: (key: string, value: AnswerValue | undefined) => void;
  view: ViewContext;
  /** Questions that take the whole line. */
  full?: string[];
  /** What is shown right after a question (a result worked out from the answers). */
  after?: Record<string, React.ReactNode>;
  /** Read-only answers in front of the questions. */
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start gap-x-[18px] gap-y-3.5">
      {children}
      {fields.map((f) => (
        <Fragment key={f.key}>
          <div className={cn("min-w-0 max-w-full", full?.includes(f.key) || f.type === "info" ? "w-full" : cellWidth(f))}>
            {view.canEdit ? (
              <FieldInput field={f} value={answers[f.key]} onChange={(v) => onChange(f.key, v as AnswerValue)} onUpload={() => {}} uploadsOff={false} links={view.links} />
            ) : (
              <FieldView field={f} value={answers[f.key]} links={view.links} dateFormat={view.dateFormat} timeZone={view.timeZone} />
            )}
          </div>
          {after?.[f.key]}
        </Fragment>
      ))}
    </div>
  );
}

/** An answer the app already knows (from the educator's record): read only. */
export function Known({ label, value, empty, wide }: { label: string; value: React.ReactNode; empty?: string; wide?: boolean }) {
  return (
    <div className={cn("min-w-0 max-w-full", wide ? "w-full sm:w-[340px]" : "w-full sm:w-auto sm:min-w-[220px]")}>
      <p className="nq-label">{label}</p>
      <div className={cn("nq-value mt-1 text-sm", !value && "text-nq-ink3")}>{value || empty}</div>
    </div>
  );
}

/** The ratio of a trip: worked out from the number of children and the adults ticked (Irene, 23/12/2026). */
export function RaRatio({ answers }: { answers: Answers }) {
  const ratio = ratioOf(answers);
  const asked = typeof answers.ratio === "string" ? answers.ratio : "";
  return (
    <div className="w-full">
      <p className="nq-label">Ratio (adults to children)</p>
      <p className="mt-1 text-sm">
        {ratio.text ? (
          <>
            <span className="text-base font-bold">{ratio.text}</span>
            <span className="text-nq-ink3">
              {" "}
              · {ratio.adults === 1 ? "1 adult counts" : `${ratio.adults} adults count`}, {ratio.children === 1 ? "1 child" : `${ratio.children} children`}
            </span>
          </>
        ) : (
          <span className="text-nq-ink3">{ratio.children ? "Tick the adults who count." : "Write the number of children and tick the adults who count."}</span>
        )}
      </p>
      {asked && <p className="text-xs text-nq-ink3">Advised for this place: {asked}</p>}
      {ratio.over && (
        <p className="mt-1 text-xs font-medium text-nq-bad">
          One family day care educator: at most {FDC_MAX.children} children, {FDC_MAX.preschool} of them preschool age or under. Other adults do not raise that limit.
        </p>
      )}
    </div>
  );
}

/** Photos or a plan of the assessment: the same control as the photo and file questions of the forms. */
export function RaFiles({
  kind,
  label,
  files,
  onChange,
  onUpload,
  view,
}: {
  kind: "photos" | "files";
  label: string;
  files: FileAnswer[];
  onChange: (files: FileAnswer[]) => void;
  onUpload: (files: FileList | null) => void;
  view: ViewContext;
}) {
  const field: FieldDef = { key: `ra-${kind}-${label}`, label, type: kind };
  return (
    <div className="min-w-0 max-w-full">
      {view.canEdit ? (
        <FieldInput field={field} value={files} onChange={(v) => onChange(Array.isArray(v) ? (v as FileAnswer[]) : [])} onUpload={onUpload} uploadsOff={false} links={view.links} />
      ) : (
        <FieldView field={field} value={files} links={view.links} dateFormat={view.dateFormat} timeZone={view.timeZone} />
      )}
      {view.uploading && view.canEdit && <p className="mt-1 text-xs text-nq-ink3">Uploading…</p>}
    </div>
  );
}
