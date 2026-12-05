"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Copy, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/app-shell/modal";
import { Pill } from "@/components/app-shell/page-parts";
import { Field, FormError, Notice, selectClass, textareaClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
import { cn } from "@/lib/utils";
import {
  expiryText,
  HELP_MAX,
  NAME_MAX,
  requiredRoles,
  type DocumentType, type ExpiryMode, type PeriodUnit } from "@/lib/documents/types";
import { copyBaseList, moveType, saveType, setTypeArchived, type TypeInput } from "@/lib/documents/actions";

type Option = { value: string; label: string };
/** Per document of the list: the people with it missing or expired, and how many expire soon. */
export type TypeProblems = Record<string, { bad: string[]; soon: number }>;

const ONLY_ONE_BY_ONE = "Only people asked one by one";
const stop = (e: React.MouseEvent) => e.stopPropagation();

/**
 * The cells every list of document types shows: Document, Required for, Optional for, Expiry. Required or optional
 * goes per role (Irene, 05/12/2026).
 */
function typeCells(t: DocumentType, roleName: (code: string) => string): ListRow["cells"] {
  const required = requiredRoles(t).map(roleName);
  const optional = t.optionalRoles.map(roleName);
  return {
    name: {
      value: t.name,
      show: (
        <span className="font-medium">
          {t.name}
          {t.askNumber && <span className="ml-1.5 text-xs font-normal text-nq-ink3">· asks the number</span>}
        </span>
      ),
      also: t.askNumber ? "asks the number" : undefined,
    },
    required: {
      value: t.roles.length ? required : [ONLY_ONE_BY_ONE],
      show: t.roles.length ? (
        required.join(", ") || <span className="text-nq-ink3">—</span>
      ) : (
        <span className="text-nq-ink3">{ONLY_ONE_BY_ONE}</span>
      ),
    },
    optional: {
      value: optional,
      show: optional.length ? optional.join(", ") : <span className="text-nq-ink3">—</span>,
    },
    expiry: { value: expiryText(t), show: <span className="text-nq-ink2">{expiryText(t)}</span> },
  };
}

const TYPE_COLUMNS: ListColumn[] = [
  { key: "name", label: "Document" },
  { key: "required", label: "Required for" },
  { key: "optional", label: "Optional for" },
  { key: "expiry", label: "Expiry" },
];

/**
 * "What we ask for": the documents a list asks for. The SAME screen for a service (Master Data -> Documents) and for
 * the NQSphere list that services copy to start (Platform -> Documents; Irene, 05/12/2026). The common list
 * (docs/base-listas.md): a click on a row opens it.
 */
export function TypesList({
  scope,
  types,
  roles,
  canEdit,
  problems,
  baseToCopy = [],
}: {
  scope: "service" | "base";
  types: DocumentType[];
  roles: Option[];
  canEdit: boolean;
  problems?: TypeProblems;
  /** Documents of the NQSphere list the service has not copied yet (service only). */
  baseToCopy?: DocumentType[];
}) {
  const [editing, setEditing] = useState<DocumentType | "new" | null>(null);
  const [copying, setCopying] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const { pending, error, run } = useAction();
  const active = types.filter((t) => !t.archived);
  const archived = types.filter((t) => t.archived);
  const roleName = (code: string) => roles.find((r) => r.value === code)?.label ?? code;
  const shown = showArchived ? archived : active;

  const columns: ListColumn[] = [
    ...TYPE_COLUMNS,
    ...(problems ? [{ key: "problems", label: "Missing or expired", type: "number" as const }] : []),
    ...(canEdit && !showArchived ? [{ key: "move", label: "", usualOrderOnly: true, className: "w-20" }] : []),
    { key: "buttons", label: "", align: "right" as const },
  ];

  const rows: ListRow[] = shown.map((t, i) => {
    const p = problems?.[t.id];
    return {
      id: t.id,
      onClick: canEdit && !t.archived ? () => setEditing(t) : undefined,
      cells: {
        ...typeCells(t, roleName),
        problems: {
          value: p?.bad.length ?? 0,
          also: p?.bad.join(" "),
          show:
            p && p.bad.length > 0 ? (
              <Pill tone="bad">{p.bad.length === 1 ? `1 · ${p.bad[0]}` : `${p.bad.length} people`}</Pill>
            ) : p && p.soon > 0 ? (
              <Pill tone="warn">{p.soon} expire soon</Pill>
            ) : (
              <span className="text-nq-ink3">—</span>
            ),
        },
        move: {
          show: (
            <span className="whitespace-nowrap" onClick={stop}>
              <button
                type="button"
                aria-label="Move up"
                disabled={pending || i === 0}
                onClick={() => run(() => moveType(scope, t.id, -1))}
                className="rounded p-1 text-nq-ink3 hover:bg-nq-hover disabled:opacity-30"
              >
                <ArrowUp className="size-4" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                aria-label="Move down"
                disabled={pending || i === shown.length - 1}
                onClick={() => run(() => moveType(scope, t.id, 1))}
                className="rounded p-1 text-nq-ink3 hover:bg-nq-hover disabled:opacity-30"
              >
                <ArrowDown className="size-4" strokeWidth={1.75} />
              </button>
            </span>
          ),
        },
        buttons: {
          show: canEdit ? (
            <span onClick={stop}>
              {t.archived ? (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={pending}
                  onClick={() => run(() => setTypeArchived(scope, t.id, false), setNotice)}
                >
                  Ask for it again
                </Button>
              ) : (
                <Button size="sm" variant="outline" onClick={() => setEditing(t)}>
                  Edit
                </Button>
              )}
            </span>
          ) : null,
        },
      },
    };
  });

  return (
    <div>
      <Notice message={notice} onClose={() => setNotice(null)} />
      <FormError message={error} />
      <DataList
        id={scope === "service" ? "what" : "base"}
        columns={columns}
        rows={rows}
        noun={["document", "documents"]}
        empty={
          showArchived
            ? "Nothing here."
            : scope === "service"
              ? "Nothing is asked for yet. Copy from the NQSphere list to start, or ask for a document."
              : "The NQSphere list is empty. Each service copies from it to start."
        }
        actions={
          <>
            {archived.length > 0 && (
              <button type="button" className="text-[13px] text-nq-acc" onClick={() => setShowArchived((v) => !v)}>
                {showArchived ? "Back to the list" : `No longer asked for (${archived.length})`}
              </button>
            )}
            {canEdit && scope === "service" && baseToCopy.length > 0 && (
              <Button variant="outline" size="sm" onClick={() => setCopying(true)}>
                <Copy strokeWidth={1.75} /> Copy from the NQSphere list ({baseToCopy.length})
              </Button>
            )}
            {canEdit && (
              <Button size="sm" onClick={() => setEditing("new")}>
                <Plus strokeWidth={1.75} /> Ask for a document
              </Button>
            )}
          </>
        }
      />
      {scope === "service" && (
        <p className="mt-3.5 rounded-lg bg-[#FAFAF8] px-3 py-2.5 text-[12.5px] text-nq-ink2">
          A new document shows at once in the My Documents of each person it is asked of. <b className="font-medium">Required</b>:
          missing or expired shows in red in To do. <b className="font-medium">Optional</b>: they can upload it; nobody is warned.
        </p>
      )}

      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === "new" ? "Ask for a document" : `Edit: ${editing?.name ?? ""}`}
      >
        {editing !== null && (
          <TypeForm
            scope={scope}
            type={editing === "new" ? null : editing}
            roles={roles}
            onDone={(m) => {
              setEditing(null);
              setNotice(m);
            }}
          />
        )}
      </Modal>

      <Modal open={copying} onClose={() => setCopying(false)} title="Copy from the NQSphere list" wide>
        {copying && (
          <CopyBase
            base={baseToCopy}
            roleName={roleName}
            onDone={(m) => {
              setCopying(false);
              setNotice(m);
            }}
          />
        )}
      </Modal>
    </div>
  );
}

/**
 * What the NQSphere list has and the service doesn't: the FDC admin ticks what to copy (Irene, 05/12/2026). Nothing
 * ticked to start: she decides. Once copied, each document is the service's own and can be changed.
 */
function CopyBase({
  base,
  roleName,
  onDone,
}: {
  base: DocumentType[];
  roleName: (code: string) => string;
  onDone: (message: string) => void;
}) {
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const { pending, error, run } = useAction();
  const toggle = (id: string) =>
    setPicked((old) => {
      const next = new Set(old);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const all = picked.size === base.length;

  const rows: ListRow[] = base.map((t) => ({
    id: t.id,
    onClick: () => toggle(t.id),
    cells: {
      tick: {
        show: (
          <input
            type="checkbox"
            aria-label={`Copy ${t.name}`}
            className="size-4 accent-[#185FA5]"
            checked={picked.has(t.id)}
            onChange={() => toggle(t.id)}
            onClick={stop}
          />
        ),
      },
      ...typeCells(t, roleName),
    },
  }));

  return (
    <div className="space-y-4">
      <p className="text-[13px] text-nq-ink2">
        These are in the NQSphere list and not in yours. Tick the ones your service asks for. Once copied, they are yours:
        you can change them like any other.
      </p>
      <DataList
        id="copy"
        columns={[{ key: "tick", label: "", className: "w-8" }, ...TYPE_COLUMNS]}
        rows={rows}
        noun={["document", "documents"]}
        empty="Nothing to copy."
        search={base.length > 8}
      />
      <FormError message={error} />
      <div className="flex items-center gap-3">
        <button
          type="button"
          className="text-[13px] text-nq-acc hover:underline"
          onClick={() => setPicked(all ? new Set() : new Set(base.map((t) => t.id)))}
        >
          {all ? "Untick all" : "Tick all"}
        </button>
        <Button
          type="button"
          className="ml-auto"
          disabled={pending || picked.size === 0}
          onClick={() => run(() => copyBaseList([...picked]), onDone)}
        >
          {pending ? "Copying..." : picked.size === 0 ? "Copy" : `Copy ${picked.size} document${picked.size === 1 ? "" : "s"}`}
        </Button>
      </div>
    </div>
  );
}

function TypeForm({
  scope,
  type,
  roles,
  onDone,
}: {
  scope: "service" | "base";
  type: DocumentType | null;
  roles: Option[];
  onDone: (message: string) => void;
}) {
  const { pending, error, run } = useAction();
  const [v, setV] = useState<TypeInput>({
    name: type?.name ?? "",
    help: type?.help ?? "",
    roles: type?.roles ?? [],
    optionalRoles: type?.optionalRoles ?? [],
    expiry: type?.expiry ?? "none",
    periodValue: type?.periodValue ?? 1,
    periodUnit: type?.periodUnit ?? "years",
    askNumber: type?.askNumber ?? false,
  });
  const set = (patch: Partial<TypeInput>) => setV((old) => ({ ...old, ...patch }));
  type Level = "no" | "required" | "optional";
  const levelOf = (code: string): Level =>
    !v.roles.includes(code) ? "no" : v.optionalRoles.includes(code) ? "optional" : "required";
  const setLevel = (code: string, level: Level) => {
    const others = v.roles.filter((r) => r !== code);
    const otherOptional = v.optionalRoles.filter((r) => r !== code);
    set({
      roles: level === "no" ? others : [...others, code],
      optionalRoles: level === "optional" ? [...otherOptional, code] : otherOptional,
    });
  };
  const levels: { value: Level; label: string }[] = [
    { value: "no", label: "Not asked" },
    { value: "required", label: "Required" },
    { value: "optional", label: "Optional" },
  ];
  const chip = (on: boolean) =>
    cn(
      "rounded-lg border px-3 py-1.5 text-[13px]",
      on ? "border-nq-ink bg-nq-ink text-white" : "border-nq-line2 bg-white hover:bg-nq-hover",
    );
  const modes: { value: ExpiryMode; label: string; hint?: string }[] = [
    { value: "none", label: "Does not expire, or the person writes the expiry date if it has one" },
    { value: "written", label: "The person always writes the expiry date", hint: "e.g. the Working with Children card, the insurance" },
    { value: "period", label: "It expires a fixed time after the issue date" },
  ];

  return (
    <div className="space-y-4">
      <Field label="Name *" htmlFor="type-name">
        <Input
          id="type-name"
          value={v.name}
          maxLength={NAME_MAX}
          placeholder="e.g. Working with Children check"
          onChange={(e) => set({ name: e.target.value })}
        />
      </Field>
      <Field label="What to upload" htmlFor="type-help" hint="Shown to the person when they upload it.">
        <textarea
          id="type-help"
          className={textareaClass}
          maxLength={HELP_MAX}
          value={v.help}
          onChange={(e) => set({ help: e.target.value })}
        />
      </Field>
      <div className="space-y-1.5">
        <p className="text-[13px] text-nq-ink2">Who gives it</p>
        {/* Per role: not asked, required or optional (Irene, 05/12/2026). */}
        <div className="divide-y divide-nq-line rounded-lg border border-nq-line">
          {roles.map((r) => (
            <div key={r.value} className="flex items-center gap-3 px-3 py-1.5">
              <span className={cn("flex-1 text-[13px]", levelOf(r.value) === "no" && "text-nq-ink3")}>{r.label}</span>
              <div className="flex gap-1" role="radiogroup" aria-label={r.label}>
                {levels.map((l) => (
                  <button
                    key={l.value}
                    type="button"
                    role="radio"
                    aria-checked={levelOf(r.value) === l.value}
                    className={cn(chip(levelOf(r.value) === l.value), "px-2.5 py-1 text-xs")}
                    onClick={() => setLevel(r.value, l.value)}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
        {/* Irene, 05/12/2026: no "Not relief educators" box. Exceptions go person by person, both ways. */}
        <p className="text-xs text-nq-ink3">
          {v.roles.length === 0
            ? "Nobody by role: only the people you ask one by one."
            : "Everyone with these roles."}{" "}
          {scope === "service"
            ? "In the Documents of each person (The Team) you can ask her for one more, or stop asking her for one."
            : "Each service can ask one person for one more, or stop asking her for one."}
        </p>
      </div>
      <div className="space-y-1.5">
        <p className="text-[13px] text-nq-ink2">Expiry</p>
        {modes.map((m) => (
          <label
            key={m.value}
            className={cn(
              "flex cursor-pointer gap-2.5 rounded-lg border px-3 py-2 text-[13px]",
              v.expiry === m.value ? "border-nq-acc bg-[#F5F9FE]" : "border-nq-line",
            )}
          >
            <input
              type="radio"
              name="expiry"
              className="mt-0.5"
              checked={v.expiry === m.value}
              onChange={() => set({ expiry: m.value })}
            />
            <span className="flex-1">
              {m.label}
              {m.hint && <span className="block text-xs text-nq-ink3">{m.hint}</span>}
              {m.value === "period" && v.expiry === "period" && (
                <span className="mt-2 flex items-center gap-2">
                  <Input
                    type="number"
                    min={1}
                    max={v.periodUnit === "years" ? 10 : 120}
                    className="w-20"
                    value={v.periodValue ?? ""}
                    onChange={(e) => set({ periodValue: e.target.value ? Number(e.target.value) : null })}
                  />
                  <select
                    className={cn(selectClass, "w-28")}
                    value={v.periodUnit ?? "years"}
                    onChange={(e) => set({ periodUnit: e.target.value as PeriodUnit })}
                  >
                    <option value="years">years</option>
                    <option value="months">months</option>
                  </select>
                  <span className="text-xs text-nq-ink3">after the issue date</span>
                </span>
              )}
            </span>
          </label>
        ))}
      </div>
      <label className="flex items-center gap-2 text-[13px]">
        <input type="checkbox" checked={v.askNumber} onChange={(e) => set({ askNumber: e.target.checked })} />
        Ask for the document number <span className="text-nq-ink3">(e.g. the WWC card number)</span>
      </label>
      <p className="rounded-lg bg-nq-page px-3 py-2 text-xs text-nq-ink2">
        To do warns each person 30 days before their document expires, and when it has expired.
      </p>
      <FormError message={error} />
      <div className="flex items-center gap-2">
        {type && (
          <Button
            type="button"
            variant="outline"
            className="mr-auto text-nq-bad"
            disabled={pending}
            onClick={() => run(() => setTypeArchived(scope, type.id, true), onDone)}
          >
            Stop asking for it
          </Button>
        )}
        <Button type="button" className="ml-auto" disabled={pending} onClick={() => run(() => saveType(scope, type?.id ?? null, v), onDone)}>
          {pending ? "Saving..." : "Save"}
        </Button>
      </div>
    </div>
  );
}
