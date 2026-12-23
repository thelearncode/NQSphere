"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/** `hint`: a short note shown at the end of its line (not searched). */
export type SearchOption = { value: string; label: string; hint?: string };

/** "coo" finds "Nicole Cooper": every word typed has to be somewhere in the name, whatever the case or the accents. */
const plain = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
export const matches = (label: string, query: string) => {
  const text = plain(label);
  return plain(query)
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => text.includes(word));
};

/**
 * A list to choose one thing from, with a box to search it (Irene, 20/12/2026: "si escribo coo, debería aparecer Nicole
 * Cooper"). The browser's own <select> only jumps to what STARTS with the letters. Use it for any list of people.
 */
export function SearchSelect({
  id,
  options,
  value,
  onChange,
  placeholder = "Search…",
  disabled,
  loading,
  emptyText = "Nobody found",
  autoFocus,
}: {
  id: string;
  options: SearchOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  loading?: boolean;
  emptyText?: string;
  autoFocus?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const chosen = options.find((o) => o.value === value);
  const found = options.filter((o) => matches(o.label, query));

  function pick(o: SearchOption) {
    onChange(o.value);
    setOpen(false);
    setQuery("");
  }

  return (
    <div className="space-y-1">
      <input
        id={id}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        autoComplete="off"
        autoFocus={autoFocus}
        disabled={disabled || loading}
        placeholder={loading ? "Loading…" : chosen && !open ? "" : placeholder}
        value={open ? query : (chosen?.label ?? "")}
        className="h-9 w-full rounded-md border border-input bg-white px-2.5 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-60"
        onFocus={() => {
          setOpen(true);
          setQuery("");
          setActive(0);
        }}
        onBlur={() => setOpen(false)}
        // The box keeps the focus after choosing: a click opens the list again.
        onClick={() => {
          if (open) return;
          setOpen(true);
          setQuery("");
          setActive(0);
        }}
        onChange={(e) => {
          // Just chosen, the box shows the name: what is typed after starts a new search, it is not added to the name.
          const typed = e.target.value;
          setQuery(!open && chosen && typed.startsWith(chosen.label) ? typed.slice(chosen.label.length) : typed);
          setActive(0);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((n) => Math.min(n + 1, found.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((n) => Math.max(n - 1, 0));
          } else if (e.key === "Enter") {
            // Enter chooses; it never sends the form that holds the box.
            e.preventDefault();
            if (open && found[active]) pick(found[active]);
          } else if (e.key === "Escape" && open) {
            // The window around closes with Esc: this one only closes the list.
            e.preventDefault();
            e.stopPropagation();
            setOpen(false);
          }
        }}
      />
      {open && (
        <ul id={`${id}-list`} role="listbox" className="max-h-44 overflow-auto rounded-md border border-nq-line bg-white py-1 text-sm shadow-sm">
          {found.length === 0 && <li className="px-3 py-2 text-nq-ink3">{emptyText}</li>}
          {found.map((o, i) => (
            <li
              key={o.value}
              role="option"
              aria-selected={o.value === value}
              // mouseDown, not click: the box loses focus (and closes the list) before a click arrives.
              onMouseDown={(e) => {
                e.preventDefault();
                pick(o);
              }}
              onMouseEnter={() => setActive(i)}
              className={cn("flex cursor-pointer justify-between gap-3 px-3 py-1.5", i === active && "bg-nq-hover", o.value === value && "font-medium")}
            >
              <span>{o.label}</span>
              {o.hint && <span className="shrink-0 text-xs font-normal text-nq-ink3">{o.hint}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
