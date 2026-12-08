"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Panel, SectionLabel } from "@/components/app-shell/page-parts";
import { FormError, Notice } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { DataList, type ListRow } from "@/components/list/data-list";
import { saveSkeleton } from "@/lib/policies/actions";
import { SECTION_MAX, USUAL_OPENING, USUAL_SECTIONS } from "@/lib/policies/types";

// The skeleton of the manual of a service (docs/base-policies.md): the sections of every policy and the opening pages.
// The same screen for NQSphere preparing a service and for the service itself ("Sections").

type Item = { key: string; id: string | null; title: string };
type Saved = { id: string; title: string }[];

const asItems = (list: Saved): Item[] => list.map((i) => ({ key: i.id, id: i.id, title: i.title }));

function ListEditor({
  serviceId,
  what,
  saved,
  title,
  usual,
  removeNote,
}: {
  serviceId: string;
  what: "sections" | "openings";
  saved: Saved;
  title: string;
  usual: string[];
  removeNote: string;
}) {
  const signature = saved.map((i) => `${i.id}:${i.title}`).join("|");
  const [state, setState] = useState({ signature, items: asItems(saved) });
  // What was saved comes back from the server (with its ids): start again from it.
  if (state.signature !== signature) setState({ signature, items: asItems(saved) });
  const items = state.items;
  const setItems = (next: Item[]) => setState({ signature, items: next });
  const [notice, setNotice] = useState<string | null>(null);
  const { pending, error, run } = useAction();
  const changed = items.map((i) => `${i.id}:${i.title}`).join("|") !== signature;

  const move = (at: number, by: number) => {
    const next = [...items];
    const [item] = next.splice(at, 1);
    next.splice(at + by, 0, item);
    setItems(next);
  };
  const icon = "rounded p-1 text-nq-ink3 hover:bg-nq-hover hover:text-nq-ink2 disabled:opacity-30";

  const rows: ListRow[] = items.map((item, i) => ({
    id: item.key,
    cells: {
      order: { value: i + 1 },
      name: {
        value: item.title,
        show: (
          <Input
            aria-label="Name"
            value={item.title}
            maxLength={SECTION_MAX}
            onChange={(e) => setItems(items.map((x) => (x.key === item.key ? { ...x, title: e.target.value } : x)))}
          />
        ),
      },
      move: {
        value: null,
        show: (
          <span className="flex justify-end">
            <button type="button" aria-label="Move up" className={icon} disabled={i === 0} onClick={() => move(i, -1)}>
              <ArrowUp className="size-4" strokeWidth={1.75} />
            </button>
            <button type="button" aria-label="Move down" className={icon} disabled={i === items.length - 1} onClick={() => move(i, 1)}>
              <ArrowDown className="size-4" strokeWidth={1.75} />
            </button>
            <button type="button" aria-label="Remove" title={removeNote} className={icon} onClick={() => setItems(items.filter((x) => x.key !== item.key))}>
              <Trash2 className="size-4" strokeWidth={1.75} />
            </button>
          </span>
        ),
      },
    },
  }));

  return (
    <div>
      <SectionLabel label={title} note={items.length} />
      <Notice message={notice} onClose={() => setNotice(null)} />
      <Panel className="px-0 py-0">
        <DataList
          id={`skeleton-${what}`}
          search={false}
          noun={["line", "lines"]}
          empty="Nothing yet."
          columns={[
            { key: "order", label: "Order", type: "number", className: "w-20" },
            { key: "name", label: "Name" },
            { key: "move", label: "", usualOrderOnly: true, className: "w-28" },
          ]}
          rows={rows}
        />
      </Panel>
      <FormError message={error} />
      <div className="mt-2.5 flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={() => setItems([...items, { key: crypto.randomUUID(), id: null, title: "" }])}>
          <Plus />
          Add
        </Button>
        {items.length === 0 && (
          <Button size="sm" variant="outline" onClick={() => setItems(usual.map((t) => ({ key: t, id: null, title: t })))}>
            Start from the usual ones
          </Button>
        )}
        <Button
          size="sm"
          disabled={!changed || pending}
          onClick={() => run(() => saveSkeleton(serviceId, what, items.map(({ id, title: t }) => ({ id, title: t }))), setNotice)}
        >
          {pending ? "Saving..." : "Save"}
        </Button>
      </div>
      <p className="mt-2 text-xs text-nq-ink3">{removeNote}</p>
    </div>
  );
}

export function SkeletonEditor({ serviceId, sections, openings }: { serviceId: string; sections: Saved; openings: Saved }) {
  return (
    <div className="grid items-start gap-6 xl:grid-cols-2">
      <ListEditor
        serviceId={serviceId}
        what="sections"
        saved={sections}
        title="Sections of every policy"
        usual={USUAL_SECTIONS}
        removeNote="Removing a section never deletes text: policies that have it keep showing it."
      />
      <ListEditor
        serviceId={serviceId}
        what="openings"
        saved={openings}
        title="Opening pages of the manual"
        usual={USUAL_OPENING}
        removeNote="A page with published text is archived, not deleted."
      />
    </div>
  );
}
