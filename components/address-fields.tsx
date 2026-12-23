"use client";

import { useEffect, useRef, useState } from "react";
import { MapPin, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Field, selectClass } from "@/components/app-shell/form-parts";
import { addressSearchEnabled, resolveAddress, suggestAddresses } from "@/lib/address-lookup/actions";
import type { AddressSuggestion } from "@/lib/address-lookup/types";
import { AU_STATES } from "@/lib/address-lookup/au-states";

export type AddressValue = {
  line1: string;
  suburb: string;
  state: string;
  postcode: string;
  /** Where the address came from ('geoscape') and its id there; empty when typed by hand. */
  source: string;
  sourceId: string;
};

export const emptyAddress: AddressValue = { line1: "", suburb: "", state: "", postcode: "", source: "", sourceId: "" };

/**
 * An Australian address: a search box (Geoscape, when it is set up) that fills the fields, and the fields themselves,
 * which can always be typed by hand. Typing by hand forgets where the address came from.
 */
export function AddressFields({
  idPrefix,
  value,
  onChange,
}: {
  idPrefix: string;
  value: AddressValue;
  onChange: (next: AddressValue) => void;
}) {
  const [enabled, setEnabled] = useState(false);
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [busy, setBusy] = useState(false);
  const latest = useRef(0);

  useEffect(() => {
    let alive = true;
    addressSearchEnabled().then((on) => alive && setEnabled(on));
    return () => {
      alive = false;
    };
  }, []);

  function search(text: string) {
    setQuery(text);
    const ticket = ++latest.current;
    if (text.trim().length < 3) {
      setSuggestions([]);
      return;
    }
    setTimeout(async () => {
      if (ticket !== latest.current) return;
      const found = await suggestAddresses(text);
      if (ticket === latest.current) setSuggestions(found);
    }, 300);
  }

  async function choose(s: AddressSuggestion) {
    latest.current++;
    setSuggestions([]);
    setQuery(s.label);
    setBusy(true);
    const a = await resolveAddress(s.id);
    setBusy(false);
    if (a) {
      onChange({ line1: a.line1, suburb: a.suburb, state: a.state, postcode: a.postcode, source: a.source, sourceId: a.sourceId });
    }
  }

  const set = (field: "line1" | "suburb" | "state" | "postcode", v: string) =>
    onChange({ ...value, [field]: v, source: "", sourceId: "" });

  return (
    // Each box as wide as its data, like every form (Irene, 23/12/2026; docs/base-diseno.md).
    <div className="flex flex-wrap items-start gap-x-2.5 gap-y-3 sm:gap-x-[18px]">
      {enabled && (
        <div className="w-full">
          <div className="relative sm:w-[340px]">
            <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-nq-ink3" strokeWidth={1.75} />
            <Input
              value={query}
              onChange={(e) => search(e.target.value)}
              placeholder={busy ? "Loading the address..." : "Search the address"}
              aria-label="Search the address"
              autoComplete="off"
              className="bg-white pl-8"
            />
            {suggestions.length > 0 && (
              <ul className="absolute z-10 mt-1 max-h-64 w-full overflow-y-auto rounded-md border border-nq-line bg-white py-1 shadow-lg">
                {suggestions.map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => choose(s)}
                      className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm hover:bg-nq-page"
                    >
                      <MapPin className="size-3.5 shrink-0 text-nq-ink3" strokeWidth={1.75} />
                      {s.label}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
      <Field label="Street address" htmlFor={`${idPrefix}-line1`} className="w-full sm:w-[340px]">
        <Input id={`${idPrefix}-line1`} value={value.line1} onChange={(e) => set("line1", e.target.value)} />
      </Field>
      <Field label="Suburb" htmlFor={`${idPrefix}-suburb`} className="w-full sm:w-[220px]">
        <Input id={`${idPrefix}-suburb`} value={value.suburb} onChange={(e) => set("suburb", e.target.value)} />
      </Field>
      <Field label="State" htmlFor={`${idPrefix}-state`} className="w-[calc(50%-5px)] sm:w-[90px]">
        <select
          id={`${idPrefix}-state`}
          value={value.state}
          onChange={(e) => set("state", e.target.value)}
          className={selectClass}
        >
          <option value="">-</option>
          {AU_STATES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Postcode" htmlFor={`${idPrefix}-postcode`} className="w-[calc(50%-5px)] sm:w-[90px]">
        <Input
          id={`${idPrefix}-postcode`}
          value={value.postcode}
          inputMode="numeric"
          maxLength={4}
          onChange={(e) => set("postcode", e.target.value)}
        />
      </Field>
    </div>
  );
}
