"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Panel, SectionLabel } from "@/components/app-shell/page-parts";
import { Field, FormError, Notice, textareaClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { CodeChecklist } from "@/components/auth/code-checklist";
import type { CodeGroup } from "@/lib/auth/catalogue";
import { deleteRole, saveRole } from "../actions";
import { useRouter } from "next/navigation";

export function RoleEditor({
  role,
  groups,
  codes,
  locked,
  canDelete,
}: {
  role: { code: string; name: string; description: string };
  groups: CodeGroup[];
  codes: string[];
  locked: string[];
  canDelete: boolean;
}) {
  const router = useRouter();
  const [name, setName] = useState(role.name);
  const [description, setDescription] = useState(role.description);
  const [selected, setSelected] = useState<Set<string>>(() => new Set(codes));
  const [notice, setNotice] = useState<string | null>(null);
  const save = useAction();
  const remove = useAction();

  const saved = new Set(codes);
  const dirty =
    name !== role.name ||
    description !== role.description ||
    selected.size !== saved.size ||
    [...selected].some((c) => !saved.has(c));

  return (
    <>
      <Notice message={notice} onClose={() => setNotice(null)} />
      <Panel className="space-y-3.5">
        <div className="grid gap-3.5 sm:grid-cols-[1fr_2fr]">
          <Field label="Name" htmlFor="role-name">
            <Input id="role-name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Code" htmlFor="role-code">
            <Input id="role-code" value={role.code} readOnly disabled />
          </Field>
        </div>
        <Field label="Description" htmlFor="role-description">
          <textarea
            id="role-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={textareaClass}
          />
        </Field>
      </Panel>

      <SectionLabel label="Codes" note={`${selected.size} ticked`} className="mt-7" />
      <Panel>
        <CodeChecklist groups={groups} selected={selected} onChange={setSelected} locked={locked} />
      </Panel>

      <div className="sticky bottom-0 mt-4 flex items-center gap-3 border-t border-nq-line bg-nq-page/95 py-3 backdrop-blur">
        <FormError message={save.error ?? remove.error} />
        {canDelete && (
          <Button
            type="button"
            variant="outline"
            disabled={remove.pending}
            onClick={() => {
              if (!window.confirm(`Delete the role ${role.name}? This can't be undone.`)) return;
              remove.run(() => deleteRole(role.code), () => router.push("/platform/roles"));
            }}
          >
            {remove.pending ? "Deleting..." : "Delete role"}
          </Button>
        )}
        <span className="ml-auto text-xs text-nq-ink3">{dirty ? "Unsaved changes" : ""}</span>
        <Button
          type="button"
          variant="outline"
          disabled={!dirty || save.pending}
          onClick={() => {
            setName(role.name);
            setDescription(role.description);
            setSelected(new Set(codes));
          }}
        >
          Undo changes
        </Button>
        <Button
          type="button"
          disabled={!dirty || save.pending}
          onClick={() => save.run(() => saveRole({ code: role.code, name, description, codes: [...selected] }), setNotice)}
        >
          {save.pending ? "Saving..." : "Save"}
        </Button>
      </div>
    </>
  );
}
