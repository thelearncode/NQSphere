"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { initials } from "@/lib/time-ago";
import type { ChatPerson } from "@/lib/chat/types";

// Choosing people in Chat (New chat, New group, Add people): a search box and the people in groups, like the boceto
// ("Parents of your children", "Your team", "Everyone at <service>"). Not a DataList: it is a picker, not a list
// (docs/base-chat.md, "Listas").

const GROUPS: { kind: ChatPerson["kind"]; label: (service: string) => string }[] = [
  { kind: "parent", label: () => "Parents of your children" },
  { kind: "team", label: () => "Your team" },
  { kind: "staff", label: (s) => `Everyone at ${s || "the service"}` },
];

export function PeoplePicker({
  people,
  serviceName,
  picked,
  onPick,
  multiple,
}: {
  people: ChatPerson[];
  serviceName: string;
  /** Ticked people (multiple). */
  picked?: ReadonlySet<string>;
  onPick: (person: ChatPerson) => void;
  multiple?: boolean;
}) {
  const [q, setQ] = useState("");
  const shown = useMemo(() => {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return people.filter((p) => {
      const text = `${p.name} ${p.role} ${p.children.join(" ")}`.toLowerCase();
      return words.every((w) => text.includes(w));
    });
  }, [people, q]);

  return (
    <div>
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-nq-ink3" strokeWidth={1.75} />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search people" className="pl-8" autoFocus />
      </div>
      <div className="mt-3 max-h-[50vh] space-y-3 overflow-y-auto">
        {GROUPS.map((g) => {
          const list = shown.filter((p) => p.kind === g.kind);
          if (!list.length) return null;
          return (
            <div key={g.kind}>
              <p className="mb-1 text-[11px] font-medium uppercase tracking-wide text-nq-ink3">{g.label(serviceName)}</p>
              <ul>
                {list.map((p) => {
                  const on = picked?.has(p.id) ?? false;
                  return (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => onPick(p)}
                        className={cn("flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left hover:bg-nq-page", on && "bg-nq-accbg")}
                      >
                        {multiple && <input type="checkbox" readOnly checked={on} tabIndex={-1} className="size-4 accent-[#185FA5]" />}
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-nq-accbg text-[11px] font-medium text-nq-acc">
                          {initials(p.name)}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-[13px] font-medium">{p.name}</span>
                          <span className="block truncate text-xs text-nq-ink3">
                            {p.kind === "parent" && p.children.length ? `Parent of ${p.children.join(", ")}` : p.role}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
        {!shown.length && <p className="py-4 text-center text-[13px] text-nq-ink3">Nobody found.</p>}
      </div>
    </div>
  );
}
