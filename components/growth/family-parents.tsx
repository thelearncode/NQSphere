"use client";

import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
import { Fold } from "@/components/app-shell/fold";
import type { FamilyContact } from "@/lib/growth/feedback";

// Who gets the email (docs/base-growth-plan.md, point 5; Irene, 07/12/2026: option A, "pero que esa sección sea plegable"). The
// parents of an educator can be 25 or more: the common list (search, sort and filter from each column) with a tick on every
// row; the tick of the header ticks the rows that are shown. The section starts folded and says how many will get the email;
// she opens it only when she needs to choose.

const COLUMNS: ListColumn[] = [
  { key: "name", label: "Parent" },
  { key: "children", label: "Children" },
  { key: "email", label: "Email" },
];

const NO_EMAIL = "No email: ask in person";

export function FamilyParents({
  contacts,
  picked,
  onChange,
  educator,
}: {
  contacts: FamilyContact[];
  picked: Set<string>;
  onChange: (next: Set<string>) => void;
  educator: string;
}) {
  const withEmail = contacts.filter((c) => c.email);
  const noEmail = new Set(contacts.filter((c) => !c.email).map((c) => c.contactId));
  const rows: ListRow[] = contacts.map((c) => ({
    id: c.contactId,
    className: c.email ? undefined : "text-nq-ink3",
    cells: {
      name: { value: c.name },
      children: { value: c.children, show: c.children.join(", ") },
      email: { value: c.email ?? NO_EMAIL },
    },
  }));
  const quick = "rounded-lg border border-nq-line2 bg-white px-3 py-[7px] text-[13px] hover:bg-nq-hover";

  if (contacts.length === 0)
    return (
      <div>
        <p className="font-medium">Who do you want to ask?</p>
        <p className="text-sm text-nq-ink3">
          There are no parents to ask: {educator} has no children with a parent or guardian yet.
        </p>
      </div>
    );

  return (
    <Fold
      title="Who do you want to ask?"
      summary={
        <>
          {picked.size} of {contacts.length} will get the email
          {noEmail.size > 0 && ` · ${noEmail.size} with no email: ask in person`}
        </>
      }
      hint={`The mothers, fathers and guardians of the children ${educator} cares for now.`}
    >
      <DataList
        id="parents"
        columns={COLUMNS}
        rows={rows}
        empty="There are no parents to ask."
        noun={["parent", "parents"]}
        selection={{ selected: picked, disabled: noEmail, onChange }}
        actions={
          <>
            <button
              type="button"
              className={quick}
              onClick={() => onChange(new Set(withEmail.map((c) => c.contactId)))}
            >
              Tick all with email
            </button>
            <button type="button" className={quick} onClick={() => onChange(new Set())}>
              Untick all
            </button>
          </>
        }
      />
    </Fold>
  );
}
