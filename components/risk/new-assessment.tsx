"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Field, FormError, selectClass } from "@/components/app-shell/form-parts";
import { Modal } from "@/components/app-shell/modal";
import { SearchSelect } from "@/components/app-shell/search-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createAssessment } from "@/lib/risk/actions";
import { BASE_TEMPLATE, libraryTemplate, placesFor } from "@/lib/risk/library";
import { RA_TYPES, raType, type TypeKey } from "@/lib/risk/types";

// "New risk assessment" (docs/base-risk-assessments.md): the type and what to start from (the blank of the type, a place
// of the library or nothing). The place is searched by name, never a list of radio buttons: there can be many (Irene,
// 23/12/2026). A home type the educator already has cannot be started twice. The same window for every role.

/** `start`: "blank", "empty" or the key of a place of the library. */
export type NewPreset = { typeKey?: TypeKey; start?: string };

type From = "blank" | "library" | "empty";

export function NewAssessment({
  preset,
  onClose,
  people,
  have,
}: {
  /** null = closed. */
  preset: NewPreset | null;
  onClose: () => void;
  people: { value: string; label: string }[];
  /** Per educator, the home types she already has. */
  have: Record<string, TypeKey[]>;
}) {
  return (
    <Modal open={preset !== null} onClose={onClose} title="New risk assessment">
      <NewForm preset={preset ?? {}} onClose={onClose} people={people} have={have} />
    </Modal>
  );
}

function NewForm({ preset, onClose, people, have }: { preset: NewPreset; onClose: () => void; people: { value: string; label: string }[]; have: Record<string, TypeKey[]> }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [educator, setEducator] = useState(people[0]?.value ?? "");
  const [type, setType] = useState<TypeKey | "">(preset.typeKey ?? "");
  const presetPlace = preset.start && preset.start !== "blank" && preset.start !== "empty" ? preset.start : "";
  const [from, setFrom] = useState<From>(presetPlace ? "library" : preset.start === "empty" ? "empty" : "blank");
  const [placeKey, setPlaceKey] = useState(presetPlace);
  const [title, setTitle] = useState("");

  const taken = new Set(have[educator] ?? []);
  const chosen = type ? raType(type) : undefined;
  const places = type ? placesFor(type) : [];
  const place = from === "library" ? places.find((t) => t.key === placeKey) : undefined;
  const base = type ? (libraryTemplate(BASE_TEMPLATE[type])?.rows ?? []) : [];
  const required = base.filter((r) => r.required).length;
  const excursion = chosen?.group === "excursion";

  const create = () => {
    setError(null);
    if (!type) return setError("Choose a type.");
    if (chosen?.group === "home" && taken.has(type)) return setError("There is already one. Open it, or make a new copy of it.");
    if (from === "library" && !place) return setError("Choose a place from the library.");
    startTransition(async () => {
      const result = await createAssessment({ educatorId: educator, typeKey: type, start: place?.key ?? from, title });
      if (result.error !== undefined) setError(result.error);
      else if (result.id) router.push(`/safety/risk-assessments/${result.id}`);
    });
  };

  const option = (value: From, label: string, hint: string) => (
    <label className="flex cursor-pointer items-start gap-2.5 text-sm">
      <input type="radio" name="start" checked={from === value} onChange={() => setFrom(value)} className="mt-1 accent-nq-acc" />
      <span>
        {label}
        <span className="block text-xs text-nq-ink3">{hint}</span>
      </span>
    </label>
  );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        create();
      }}
      className="space-y-4"
    >
      {people.length > 1 && (
        <Field label="Educator" htmlFor="ra-educator">
          <select id="ra-educator" value={educator} onChange={(e) => setEducator(e.target.value)} className={selectClass}>
            {people.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </Field>
      )}
      <Field label="Type" htmlFor="ra-type">
        <select
          id="ra-type"
          value={type}
          onChange={(e) => {
            const next = e.target.value as TypeKey | "";
            setType(next);
            // The place chosen stays from one kind of excursion to the other.
            if (from === "library" && (!next || placesFor(next).length === 0)) setFrom("blank");
          }}
          className={selectClass}
        >
          <option value="">Choose…</option>
          {(["excursion", "home"] as const).map((group) => (
            <optgroup key={group} label={group === "home" ? "Home" : "Excursions"}>
              {RA_TYPES.filter((t) => t.group === group).map((t) => (
                <option key={t.key} value={t.key} disabled={group === "home" && taken.has(t.key)}>
                  {t.name}
                  {group === "home" && taken.has(t.key) ? " (already has one)" : ""}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        {chosen && <p className="text-xs text-nq-ink3">{chosen.rule}</p>}
      </Field>
      {type && (
        <fieldset className="space-y-2.5">
          <legend className="nq-label mb-1.5">Start from</legend>
          {option("blank", "The blank one of this type", `Its sections and its ${base.length} lines, to make yours.`)}
          {places.length > 0 && option("library", "A place from the library", `${places.length} ${places.length === 1 ? "place" : "places"}. Search by name.`)}
          {from === "library" && places.length > 0 && (
            <div className="pl-7">
              <SearchSelect
                id="ra-place"
                options={places.map((t) => ({ value: t.key, label: t.name, hint: `${t.rows.length} lines` }))}
                value={placeKey}
                onChange={setPlaceKey}
                placeholder="Search a place…"
                emptyText="No place found"
                autoFocus={!place}
              />
              {place && <p className="mt-1 text-xs text-nq-ink3">{place.rows.length} lines, to make yours.</p>}
            </div>
          )}
          {option(
            "empty",
            "Empty, from scratch",
            required ? `Only the sections. Before signing, the ${required} lines your service requires must be in.` : "Only the sections: you write the lines.",
          )}
        </fieldset>
      )}
      <Field label={excursion ? "Name of the excursion" : "Name"} htmlFor="ra-title">
        <Input id="ra-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={place?.name ?? (excursion ? "For example Bathers Park" : (chosen?.name ?? ""))} maxLength={160} />
      </Field>
      <FormError message={error} />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Creating…" : "Create"}
        </Button>
      </div>
    </form>
  );
}
