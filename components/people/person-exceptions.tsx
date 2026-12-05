"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Panel, Pill } from "@/components/app-shell/page-parts";
import { DataList } from "@/components/list/data-list";
import { Field, FormError, Notice, selectClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import type { CodeGroup } from "@/lib/auth/catalogue";
import { addException, removeException } from "@/lib/people/actions";

export type ExceptionRow = {
  id: number;
  code: string;
  effect: "grant" | "revoke";
  validFrom: string | null;
  validTo: string | null;
  reason: string | null;
};

const show = (date: string | null) => (date ? date.split("-").reverse().join("/") : null);

function period(r: ExceptionRow) {
  const from = show(r.validFrom);
  const to = show(r.validTo);
  if (from && to) return `${from} to ${to}`;
  if (from) return `From ${from}`;
  if (to) return `Until ${to}`;
  return "Always";
}

const emptyForm = { code: "", effect: "grant", validFrom: "", validTo: "", reason: "" };

/**
 * Exceptions: one code given (grant) or taken away (revoke) for one person, on top of their roles, with optional dates.
 * A code taken away wins over the same code in a role.
 */
export function PersonExceptions({
  userId,
  rows,
  groups,
  readOnly,
}: {
  userId: string;
  rows: ExceptionRow[];
  groups: CodeGroup[];
  readOnly: boolean;
}) {
  const [form, setForm] = useState(emptyForm);
  const [notice, setNotice] = useState<string | null>(null);
  const add = useAction();
  const remove = useAction();
  const labelOf = new Map(groups.flatMap((g) => g.codes.map((c) => [c.code, `${g.label} · ${c.label}`] as const)));
  const set = (field: keyof typeof emptyForm, value: string) => setForm({ ...form, [field]: value });

  return (
    <>
      <Notice message={notice} onClose={() => setNotice(null)} />
      <DataList
        id="exceptions"
        noun={["exception", "exceptions"]}
        empty="No exceptions: only the codes of the roles."
        columns={[
          { key: "effect", label: "What" },
          { key: "code", label: "Code" },
          { key: "period", label: "When" },
          ...(readOnly ? [] : [{ key: "remove", label: "", align: "right" as const }]),
        ]}
        rows={rows.map((r) => {
          const effect = r.effect === "grant" ? "Given" : "Taken away";
          const label = labelOf.get(r.code) ?? r.code;
          return {
            id: String(r.id),
            cells: {
              effect: { value: effect, show: <Pill tone={r.effect === "grant" ? "ok" : "bad"}>{effect}</Pill> },
              code: {
                value: label,
                also: [r.code, r.reason].filter(Boolean).join(" "),
                show: (
                  <span className="min-w-0">
                    <span className="font-medium">{label}</span>
                    <code className="ml-2 text-[11px] text-nq-ink3">{r.code}</code>
                    {r.reason && <span className="block text-xs text-nq-ink3">{r.reason}</span>}
                  </span>
                ),
              },
              period: { value: period(r), show: <span className="whitespace-nowrap text-nq-ink2">{period(r)}</span> },
              remove: {
                show: (
                  <button
                    type="button"
                    disabled={remove.pending}
                    onClick={() => remove.run(() => removeException(userId, r.id), setNotice)}
                    className="text-xs text-nq-bad hover:underline disabled:opacity-50"
                  >
                    Remove
                  </button>
                ),
              },
            },
          };
        })}
      />

      <Panel className={readOnly && !remove.error ? "hidden" : "mt-3 px-0 py-0"}>
        {!readOnly && (
          <div className="space-y-3 px-5 py-4">
            <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
              <Field label="Code" htmlFor="exception-code">
                <select
                  id="exception-code"
                  value={form.code}
                  onChange={(e) => set("code", e.target.value)}
                  className={selectClass}
                >
                  <option value="">Choose...</option>
                  {groups.map((g) => (
                    <optgroup key={g.key} label={g.label}>
                      {g.codes.map((c) => (
                        <option key={c.code} value={c.code}>
                          {/* The code too, as Roles and Authorizations shows it (Irene, 05/12/2026). */}
                          {c.label} ({c.code})
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </Field>
              <Field label="What" htmlFor="exception-effect">
                <select
                  id="exception-effect"
                  value={form.effect}
                  onChange={(e) => set("effect", e.target.value)}
                  className={selectClass}
                >
                  <option value="grant">Give</option>
                  <option value="revoke">Take away</option>
                </select>
              </Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-[1fr_1fr_2fr]">
              <Field label="From (optional)" htmlFor="exception-from">
                <Input
                  id="exception-from"
                  type="date"
                  value={form.validFrom}
                  onChange={(e) => set("validFrom", e.target.value)}
                  className="bg-white"
                />
              </Field>
              <Field label="Until (optional)" htmlFor="exception-to">
                <Input
                  id="exception-to"
                  type="date"
                  value={form.validTo}
                  onChange={(e) => set("validTo", e.target.value)}
                  className="bg-white"
                />
              </Field>
              <Field label="Reason" htmlFor="exception-reason">
                <Input id="exception-reason" value={form.reason} onChange={(e) => set("reason", e.target.value)} />
              </Field>
            </div>
            <FormError message={add.error ?? remove.error} />
            <div className="flex justify-end">
              <Button
                type="button"
                variant="outline"
                disabled={!form.code || add.pending}
                onClick={() =>
                  add.run(
                    () => addException(userId, form),
                    (message) => {
                      setForm(emptyForm);
                      setNotice(message);
                    },
                  )
                }
              >
                {add.pending ? "Adding..." : "Add exception"}
              </Button>
            </div>
          </div>
        )}
        {readOnly && remove.error && (
          <div className="px-5 py-3">
            <FormError message={remove.error} />
          </div>
        )}
      </Panel>
    </>
  );
}
