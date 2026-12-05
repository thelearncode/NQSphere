"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, SortAsc } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/app-shell/modal";
import { Field, FormError } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
import { cn } from "@/lib/utils";
import { deleteCategory, orderCategories, saveCategory, setCategoryArchived } from "@/lib/ideas/actions";
import { CATEGORY_NAME_MAX, colourOf, type Idea, type IdeaCategory } from "@/lib/ideas/types";

const COLUMNS: ListColumn[] = [
  { key: "move", label: "", usualOrderOnly: true, className: "w-20" },
  { key: "code", label: "Code" },
  { key: "name", label: "Name" },
  { key: "colour", label: "Colour" },
  { key: "ideas", label: "Ideas", type: "number", align: "right" },
  { key: "status", label: "Status" },
  { key: "buttons", label: "", align: "right" },
];

/** Colours to choose quickly (the palette of riskcare); any other with the picker. */
const SWATCHES = ["#377ceb", "#14a4cc", "#1fad79", "#33a346", "#d9a400", "#f37a16", "#ec5f3c", "#e74b8c", "#8c5ae2", "#5c63e0", "#8a8984"];

const stop = (e: React.MouseEvent) => e.stopPropagation();

/**
 * The categories of the ideas (NQSphere team; Irene, 05/12/2026: here and not in Master Data). Two letters start the
 * code of each idea; a colour marks it. A category with ideas is archived, never deleted: nobody can choose it for a
 * new idea, the ideas keep it. Order with the arrows or A-Z.
 */
export function CategoriesWindow({
  categories,
  ideas,
  onClose,
  onDone,
}: {
  categories: IdeaCategory[];
  ideas: Idea[];
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const [editing, setEditing] = useState<IdeaCategory | "new" | null>(null);
  const { pending, error, run } = useAction();
  const active = categories.filter((c) => !c.archived);
  const used = (id: string) => ideas.filter((i) => i.categoryId === id).length;

  function move(index: number, by: -1 | 1) {
    const ids = active.map((c) => c.id);
    const to = index + by;
    if (to < 0 || to >= ids.length) return;
    [ids[index], ids[to]] = [ids[to], ids[index]];
    run(() => orderCategories(ids));
  }

  const rows: ListRow[] = categories.map((c) => {
    const n = used(c.id);
    const i = active.indexOf(c);
    return {
      id: c.id,
      onClick: () => setEditing(c),
      cells: {
        move: {
          show: c.archived ? null : (
            <span className="whitespace-nowrap" onClick={stop}>
              <button
                type="button"
                aria-label="Move up"
                disabled={pending || i === 0}
                onClick={() => move(i, -1)}
                className="rounded p-1 text-nq-ink3 hover:bg-nq-hover disabled:opacity-30"
              >
                <ArrowUp className="size-4" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                aria-label="Move down"
                disabled={pending || i === active.length - 1}
                onClick={() => move(i, 1)}
                className="rounded p-1 text-nq-ink3 hover:bg-nq-hover disabled:opacity-30"
              >
                <ArrowDown className="size-4" strokeWidth={1.75} />
              </button>
            </span>
          ),
        },
        code: { value: c.code, show: <span className="font-mono text-[12px] text-nq-ink2">{c.code}</span> },
        name: { value: c.name },
        colour: {
          value: c.colour.toUpperCase(),
          show: (
            <span className="inline-flex items-center gap-1.5 text-xs text-nq-ink2">
              <span className="size-4 rounded-[5px]" style={{ background: colourOf(c) }} />
              {c.colour.toUpperCase()}
            </span>
          ),
        },
        ideas: { value: n },
        status: {
          value: c.archived ? "Archived" : "Active",
          show: (
            <span
              className={cn(
                "rounded-md px-[7px] py-0.5 text-xs",
                c.archived ? "bg-[#EFEFEC] text-nq-ink3" : "bg-nq-okbg text-nq-ok",
              )}
            >
              {c.archived ? "Archived" : "Active"}
            </span>
          ),
        },
        buttons: {
          show: (
            <span className="flex justify-end gap-1.5" onClick={stop}>
              <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => setCategoryArchived(c.id, !c.archived), onDone)}>
                {c.archived ? "Restore" : "Archive"}
              </Button>
              {n === 0 && (
                <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => deleteCategory(c.id), onDone)}>
                  Delete
                </Button>
              )}
            </span>
          ),
        },
      },
    };
  });

  const sorted = [...active].sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));
  const alreadySorted = sorted.every((c, i) => c.id === active[i]?.id);

  return (
    <Modal open onClose={onClose} title="Categories" wide>
      {editing ? (
        <CategoryForm
          category={editing === "new" ? null : editing}
          onCancel={() => setEditing(null)}
          onSaved={(m) => {
            setEditing(null);
            onDone(m);
          }}
        />
      ) : (
        <>
          <p className="mb-3 text-[13px] text-nq-ink2">
            The two letters start the code of each idea (FO-00003). A category with ideas can&apos;t be deleted: archive it and
            nobody can choose it for a new idea.
          </p>
          <FormError message={error} />
          <DataList
            id="idea-categories"
            columns={COLUMNS}
            rows={rows}
            noun={["category", "categories"]}
            empty="No categories yet. Ideas can be written without one."
            actions={
              <>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pending || alreadySorted}
                  onClick={() => run(() => orderCategories(sorted.map((c) => c.id)), onDone)}
                >
                  <SortAsc strokeWidth={1.75} /> Sort A–Z
                </Button>
                <Button size="sm" onClick={() => setEditing("new")}>
                  <Plus strokeWidth={1.75} /> Add category
                </Button>
              </>
            }
          />
        </>
      )}
    </Modal>
  );
}

function CategoryForm({
  category,
  onCancel,
  onSaved,
}: {
  category: IdeaCategory | null;
  onCancel: () => void;
  onSaved: (message: string) => void;
}) {
  const [code, setCode] = useState(category?.code ?? "");
  const [name, setName] = useState(category?.name ?? "");
  const [colour, setColour] = useState(category?.colour ?? SWATCHES[0]);
  const { pending, error, run } = useAction();
  return (
    <form
      className="mx-auto max-w-md space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => saveCategory(category?.id ?? null, { code, name, colour }), onSaved);
      }}
    >
      <h3 className="font-medium">{category ? "Edit category" : "New category"}</h3>
      <Field label="Name" htmlFor="cat-name">
        <Input id="cat-name" value={name} maxLength={CATEGORY_NAME_MAX} onChange={(e) => setName(e.target.value)} />
      </Field>
      <Field
        label="Code"
        htmlFor="cat-code"
        hint={category ? "Changing it changes the letters of the code of all its ideas; their numbers stay." : "Two letters A to Z."}
      >
        <Input
          id="cat-code"
          value={code}
          maxLength={2}
          className="w-20 font-mono uppercase"
          onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, ""))}
        />
      </Field>
      <Field label="Colour" htmlFor="cat-colour">
        <div className="flex flex-wrap items-center gap-1.5">
          {SWATCHES.map((s) => (
            <button
              key={s}
              type="button"
              aria-label={s}
              onClick={() => setColour(s)}
              className={cn("size-6 rounded-md border-2", colour === s ? "border-nq-ink" : "border-transparent")}
              style={{ background: s }}
            />
          ))}
          <input
            id="cat-colour"
            type="color"
            value={colour}
            onChange={(e) => setColour(e.target.value.toLowerCase())}
            className="h-7 w-10 cursor-pointer rounded border border-nq-line2 bg-white"
          />
        </div>
      </Field>
      <FormError message={error} />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" size="sm" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" size="sm" disabled={pending}>
          Save
        </Button>
      </div>
    </form>
  );
}
