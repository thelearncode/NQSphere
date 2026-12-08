"use client";

import { X } from "lucide-react";
import { selectClass } from "@/components/app-shell/form-parts";
import type { TeamPerson } from "@/lib/meetings/types";

// Choosing people of the team, one by one or a whole role at once ("All educators"): the guests of a meeting, who does
// an action and who was on a call.

export function Chip({ label, onRemove }: { label: string; onRemove?: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-nq-page px-2.5 py-0.5 text-[13px]">
      {label}
      {onRemove && (
        <button type="button" aria-label={`Remove ${label}`} onClick={onRemove} className="rounded-full text-nq-ink3 hover:text-nq-ink">
          <X className="size-3.5" strokeWidth={1.75} />
        </button>
      )}
    </span>
  );
}

export function PeoplePicker({
  id,
  team,
  value,
  onChange,
  placeholder = "Add a person…",
}: {
  id: string;
  team: TeamPerson[];
  value: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
}) {
  const roles = [...new Set(team.map((p) => p.role).filter(Boolean))];
  const left = team.filter((p) => !value.includes(p.id));
  const names = new Map(team.map((p) => [p.id, p.name]));
  return (
    <div className="space-y-1.5">
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {value.map((v) => (
            <Chip key={v} label={names.get(v) ?? "Someone"} onRemove={() => onChange(value.filter((x) => x !== v))} />
          ))}
        </div>
      )}
      <select
        id={id}
        className={selectClass}
        value=""
        onChange={(e) => {
          const chosen = e.target.value;
          if (!chosen) return;
          const add = chosen.startsWith("role:") ? left.filter((p) => p.role === chosen.slice(5)).map((p) => p.id) : [chosen];
          onChange([...value, ...add]);
        }}
      >
        <option value="">{placeholder}</option>
        {roles.map((r) => (
          <option key={r} value={`role:${r}`} disabled={!left.some((p) => p.role === r)}>
            Everyone with the role {r}
          </option>
        ))}
        {left.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
            {p.role ? ` (${p.role})` : ""}
          </option>
        ))}
      </select>
    </div>
  );
}
