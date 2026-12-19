"use client";

import { useState } from "react";
import { saveTemplate } from "@/lib/care-plans/template-actions";
import type { TableDef, TableRow } from "@/lib/forms/types";
import { newRowId } from "@/lib/forms/table";
import { BackLink, Panel, SectionLabel } from "@/components/app-shell/page-parts";
import { Field, FormError, Notice } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { TableInput } from "@/components/forms/table-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// The editor of one template (mockup #template): its name, what it is for, its communication plan and its risks. The rows
// are the ones every new plan from it starts with; {child}, {condition} and {service} are filled in each plan.

const COMM: TableDef = {
  columns: [
    { key: "who", label: "Who", type: "short_text", width: 2 },
    { key: "will", label: "Will", type: "long_text", width: 8 },
  ],
};
const RISKS: TableDef = {
  columns: [
    { key: "risk", label: "Risk", type: "long_text", width: 3 },
    { key: "strategy", label: "Strategy", type: "long_text", width: 6 },
    {
      key: "who",
      label: "Who",
      type: "choice",
      width: 2,
      options: [
        { key: "educator", label: "Educator" },
        { key: "parent", label: "Parent" },
        { key: "service", label: "Service" },
        { key: "educator_parent", label: "Educator / Parent" },
      ],
    },
    // Where each row starts (Irene, 19/12/2026): the plan changes it for the child.
    { key: "level", label: "Level", type: "risk", width: 2 },
  ],
};

const withIds = (rows: Record<string, string>[]): TableRow[] => rows.map((r) => ({ ...r, _id: newRowId() }) as TableRow);

export function TemplateEditor({
  id,
  backHref,
  backLabel,
  name: first,
  description: firstDescription,
  comm: firstComm,
  risks: firstRisks,
  published,
  whose,
  rowsTitle = "Risk minimisation plan",
  noComm,
}: {
  /** This kind of plan has no communication plan (Court Order). */
  noComm?: boolean;
  /** What the table of rows is called in this kind of plan ("Strategies"). */
  rowsTitle?: string;
  id: string;
  backHref: string;
  backLabel: string;
  name: string;
  description: string;
  comm: Record<string, string>[];
  risks: Record<string, string>[];
  /** Has it been published at least once? */
  published: boolean;
  /** "Your service", "NQSphere base" or the name of a service. */
  whose: string;
}) {
  const [name, setName] = useState(first);
  const [description, setDescription] = useState(firstDescription);
  const [comm, setComm] = useState<TableRow[]>(() => withIds(firstComm));
  const [risks, setRisks] = useState<TableRow[]>(() => withIds(firstRisks));
  const [notice, setNotice] = useState<string | null>(null);
  const { pending, error, run } = useAction();
  const save = (publish: boolean) => run(() => saveTemplate(id, { name, description, comm, risks }, publish), (m) => setNotice(m));
  return (
    <>
      <BackLink href={backHref} label={backLabel} />
      <div className="mb-4 flex flex-wrap items-center gap-2 pr-28">
        <h1 className="mr-auto text-2xl font-medium">{name || "Template"}</h1>
        <span className="text-[13px] text-nq-ink3">{whose} · {published ? "published before" : "never published"}</span>
        <Button type="button" variant="outline" disabled={pending} onClick={() => save(false)}>
          Save draft
        </Button>
        <Button type="button" disabled={pending} onClick={() => save(true)}>
          Publish
        </Button>
      </div>
      <Notice message={notice} onClose={() => setNotice(null)} />
      <div className="mb-3">
        <FormError message={error} />
      </div>
      <div className="max-w-5xl space-y-5">
        <Panel className="grid gap-3 sm:grid-cols-2">
          <Field label="Name" htmlFor="te-name">
            <Input id="te-name" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="What it is for" htmlFor="te-desc" hint="Who creates a plan reads it when choosing.">
            <Input id="te-desc" value={description} maxLength={300} onChange={(e) => setDescription(e.target.value)} />
          </Field>
        </Panel>
        {!noComm && (
          <div>
            <SectionLabel label="Communication plan" note="{child}, {condition} and {service} are filled in each plan" />
            <Panel>
              <TableInput table={COMM} label="Communication plan" value={comm} onChange={setComm} />
            </Panel>
          </div>
        )}
        <div>
          <SectionLabel label={rowsTitle} note="The level is where each row starts; it can be changed in each plan" />
          <Panel>
            <TableInput table={RISKS} label={rowsTitle} value={risks} onChange={setRisks} />
          </Panel>
        </div>
        <p className="text-xs text-nq-ink3">
          Publishing changes only the plans created from now on: the ones already made keep their own copy.
        </p>
      </div>
    </>
  );
}
