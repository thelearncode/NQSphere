"use client";

import { useState } from "react";
import { Lock, Users, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/app-shell/modal";
import { Field, FormError } from "@/components/app-shell/form-parts";
import { SearchSelect } from "@/components/app-shell/search-select";
import { useAction } from "@/components/app-shell/use-action";
import { addLink, moveItems, setAccess } from "@/lib/shared-files/actions";
import { chainOf, childrenOf, insideOf, type SharedItem, type SharedPerson, type SharedRole } from "@/lib/shared-files/types";
import { ItemIcon } from "./file-icon";

// The windows of Shared Files: add a link, who can see, move to.

const Footer = ({ children }: { children: React.ReactNode }) => <div className="flex flex-wrap items-center justify-end gap-2">{children}</div>;

export function LinkDialog({ parentId, onClose }: { parentId: string | null; onClose: (message?: string) => void }) {
  const { pending, error, run } = useAction();
  const [url, setUrl] = useState("");
  const [name, setName] = useState("");
  return (
    <form
      className="space-y-3.5"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => addLink(parentId, name, url), onClose);
      }}
    >
      <Field label="Web address" htmlFor="sf-url">
        <Input id="sf-url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" autoFocus required />
      </Field>
      <Field label="Name" htmlFor="sf-name" hint="Links use no space. For a long video, add it here as a link.">
        <Input id="sf-name" value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
      <FormError message={error} />
      <Footer>
        <Button type="button" variant="outline" onClick={() => onClose()}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Adding..." : "Add link"}
        </Button>
      </Footer>
    </form>
  );
}

/** How many of the people of the service can open an item with this rule on top of the folders above it. */
function whoSees(items: SharedItem[], item: SharedItem, rule: { restricted: boolean; roles: string[]; people: string[] }, people: SharedPerson[]) {
  const chain = chainOf(items, item.id).map((x) => (x.id === item.id ? { ...x, ...rule } : x));
  return people.filter((p) => !p.manages && chain.every((x) => !x.restricted || x.people.includes(p.id) || x.roles.some((r) => p.roles.includes(r))));
}

export function AccessDialog({
  items,
  item,
  people,
  roles,
  onClose,
}: {
  items: SharedItem[];
  item: SharedItem;
  people: SharedPerson[];
  roles: SharedRole[];
  onClose: (message?: string) => void;
}) {
  const { pending, error, run } = useAction();
  // The admin always sees everything: not in the list of roles to tick.
  const choices = roles.filter((r) => r.code !== "SERVICE_ADMIN");
  // A role whose people all manage Shared Files sees everything too: shown ticked, and it cannot be unticked.
  const always = (code: string) => {
    const members = people.filter((p) => p.roles.includes(code));
    return members.length > 0 && members.every((p) => p.manages);
  };
  const [restricted, setRestricted] = useState(item.restricted);
  const [picked, setPicked] = useState<string[]>(item.restricted ? item.roles : choices.map((r) => r.code));
  const [named, setNamed] = useState<string[]>(item.people);
  const parent = chainOf(items, item.id).at(-2);
  const rule = { restricted, roles: picked, people: named };
  const count = whoSees(items, item, rule, people).length;
  // Named people who cannot open a folder above: they would not see it.
  const blocked = restricted
    ? named.filter((id) => !whoSees(items, item, rule, people).some((p) => p.id === id) && !people.find((p) => p.id === id)?.manages)
    : [];
  const nameOf = (id: string) => people.find((p) => p.id === id)?.name ?? "Someone who left";
  const roleName = (p: SharedPerson) => roles.find((r) => p.roles.includes(r.code))?.name ?? "";

  return (
    <div className="space-y-3 text-sm">
      <label className="flex items-start gap-2">
        <input type="radio" name="sf-rule" className="mt-1" checked={!restricted} onChange={() => setRestricted(false)} />
        {parent ? `Same as the folder “${parent.name}”` : "Everyone in the service"}
      </label>
      <label className="flex items-start gap-2">
        <input type="radio" name="sf-rule" className="mt-1" checked={restricted} onChange={() => setRestricted(true)} />
        Only the ones I choose
      </label>
      {restricted && (
        <div className="space-y-2 border-l-2 border-nq-line pl-4">
          {choices.map((r) => (
            <label key={r.code} className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={always(r.code) || picked.includes(r.code)}
                disabled={always(r.code)}
                onChange={() => setPicked(picked.includes(r.code) ? picked.filter((c) => c !== r.code) : [...picked, r.code])}
              />
              {r.name}
              <span className="text-nq-ink3">{people.filter((p) => p.roles.includes(r.code)).length}</span>
              {always(r.code) && <span className="text-xs text-nq-ink3">· manage Shared Files, they always see it</span>}
            </label>
          ))}
          <p className="nq-label pt-1">Also these people</p>
          {named.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {named.map((id) => (
                <span key={id} className="inline-flex items-center gap-1 rounded-full bg-nq-accbg px-2 py-0.5 text-xs text-nq-acc">
                  {nameOf(id)}
                  <button type="button" aria-label={`Remove ${nameOf(id)}`} onClick={() => setNamed(named.filter((n) => n !== id))}>
                    <X className="size-3" strokeWidth={2} />
                  </button>
                </span>
              ))}
            </div>
          )}
          <SearchSelect
            id="sf-person"
            placeholder="Add a person by name…"
            value=""
            options={people.filter((p) => !named.includes(p.id)).map((p) => ({ value: p.id, label: `${p.name} · ${roleName(p)}` }))}
            onChange={(id) => setNamed([...named, id])}
          />
        </div>
      )}
      <p className="flex items-start gap-2 rounded-lg bg-nq-accbg px-3 py-2 text-nq-acc">
        <Users className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
        <span>
          {count} {count === 1 ? "person" : "people"} can see it, besides whoever manages Shared Files.
          {item.kind === "folder" && " What is inside can be narrower, never wider."}
        </span>
      </p>
      {blocked.length > 0 && (
        <p className="flex items-start gap-2 rounded-lg bg-nq-warnbg px-3 py-2 text-nq-warn">
          <Lock className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
          <span>
            {blocked.map(nameOf).join(", ")} will not see it: they cannot open a folder above it.
          </span>
        </p>
      )}
      <FormError message={error} />
      <Footer>
        <Button type="button" variant="outline" onClick={() => onClose()}>
          Cancel
        </Button>
        <Button
          type="button"
          disabled={pending || (restricted && !picked.length && !named.length)}
          onClick={() => run(() => setAccess(item.id, restricted, restricted ? picked : [], restricted ? named : []), onClose)}
        >
          {pending ? "Saving..." : "Save"}
        </Button>
      </Footer>
    </div>
  );
}

export function MoveDialog({ items, ids, onClose }: { items: SharedItem[]; ids: string[]; onClose: (message?: string) => void }) {
  const { pending, error, run } = useAction();
  const [target, setTarget] = useState<string | null | undefined>(undefined);
  // Not into itself or into something inside it.
  const no = new Set(ids.flatMap((id) => [id, ...insideOf(items, id).map((i) => i.id)]));
  const branch = (parentId: string | null, depth: number): React.ReactNode =>
    childrenOf(items, parentId)
      .filter((f) => f.kind === "folder" && !no.has(f.id))
      .map((f) => (
        <div key={f.id}>
          <Row depth={depth} on={target === f.id} onClick={() => setTarget(f.id)}>
            <ItemIcon item={f} size={17} />
            {f.name}
          </Row>
          {branch(f.id, depth + 1)}
        </div>
      ));
  return (
    <div className="space-y-3">
      <div className="max-h-72 overflow-auto rounded-lg border border-nq-line2 p-1.5 text-sm">
        <Row depth={0} on={target === null} onClick={() => setTarget(null)}>
          <ItemIcon item={{ kind: "folder", name: "" }} size={17} />
          Shared Files
        </Row>
        {branch(null, 1)}
      </div>
      <p className="text-[13px] text-nq-ink3">Who can see it follows the folder it goes to, unless it has its own rule.</p>
      <FormError message={error} />
      <Footer>
        <Button type="button" variant="outline" onClick={() => onClose()}>
          Cancel
        </Button>
        <Button type="button" disabled={pending || target === undefined} onClick={() => run(() => moveItems(ids, target ?? null), onClose)}>
          {pending ? "Moving..." : "Move"}
        </Button>
      </Footer>
    </div>
  );
}

const Row = ({ depth, on, onClick, children }: { depth: number; on: boolean; onClick: () => void; children: React.ReactNode }) => (
  <button
    type="button"
    onClick={onClick}
    className={cn("flex w-full items-center gap-2 rounded-md py-1 pr-2 text-left hover:bg-nq-hover", on && "bg-nq-accbg text-nq-acc")}
    style={{ paddingLeft: 6 + depth * 18 }}
  >
    {children}
  </button>
);

/** A question before something is thrown away. */
export function Confirm({
  open,
  title,
  text,
  action,
  pending,
  error,
  onYes,
  onClose,
}: {
  open: boolean;
  title: string;
  text: string;
  action: string;
  pending: boolean;
  error: string | null;
  onYes: () => void;
  onClose: () => void;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <div className="space-y-3.5 text-sm">
        <p className="text-nq-ink2">{text}</p>
        <FormError message={error} />
        <Footer>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" disabled={pending} onClick={onYes}>
            {pending ? "Working..." : action}
          </Button>
        </Footer>
      </div>
    </Modal>
  );
}
