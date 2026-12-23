"use client";

import { Plus, X } from "lucide-react";
import { selectClass, textareaClass } from "@/components/app-shell/form-parts";
import { RaFields, RaFiles, Known, type ViewContext } from "@/components/risk/ra-fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate } from "@/lib/date-format";
import { newRowId } from "@/lib/forms/table";
import type { AnswerValue, FileAnswer } from "@/lib/forms/types";
import { fieldsOf, RESTRAINTS_TEXT, BOARDING_HINT } from "@/lib/risk/fields";
import { needsRestraints } from "@/lib/risk/model";
import type { RaFile } from "@/lib/risk/read";
import type { RaDoc, RaStop, TypeKey } from "@/lib/risk/types";

// The route and the transport of a risk assessment (docs/base-risk-assessments.md; Irene, 23/12/2026): the trip starts
// and ends at the educator's home, with as many stops as needed; the vehicle and the seats come from her Transport
// records, and she ticks that the seatbelt and restraint requirements are met.

type Update = (change: (doc: RaDoc) => RaDoc) => void;

/** "09:00" to "12:30" -> "3 h 30 min"; "" when a time is missing or the order is wrong. */
function duration(out: string, back: string): string {
  const minutes = (t: string) => Number(t.split(":")[0]) * 60 + Number(t.split(":")[1]);
  if (!out || !back) return "";
  const total = minutes(back) - minutes(out);
  if (total <= 0) return "";
  const h = Math.floor(total / 60);
  const m = total % 60;
  return [h ? `${h} h` : "", m ? `${m} min` : ""].filter(Boolean).join(" ");
}

export function RaRoute({
  doc,
  update,
  view,
  address,
  onUpload,
  mapLabel,
}: {
  doc: RaDoc;
  update: Update;
  view: ViewContext;
  address: string;
  onUpload: (files: FileList | null) => void;
  mapLabel: string;
}) {
  const setStop = (id: string, patch: Partial<RaStop>) => update((d) => ({ ...d, stops: d.stops.map((s) => (s.id === id ? { ...s, ...patch } : s)) }));
  const setEnd = (key: "out" | "back", value: string) => update((d) => ({ ...d, ends: { ...d.ends, [key]: value } }));
  const time = (label: string, value: string, set: (v: string) => void) =>
    view.canEdit ? (
      <label className="space-y-1.5">
        <span className="nq-label">{label}</span>
        <Input type="time" value={value} onChange={(e) => set(e.target.value)} className="w-32 bg-white" />
      </label>
    ) : (
      <Known label={label} value={value} empty="Not said" />
    );
  const home = address ? `Home: ${address}` : "Home (no address yet: add it in My Home)";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-x-[18px] gap-y-3">
        <p className="w-full text-sm">
          <span className="font-medium">Start.</span> {home}
        </p>
        {time("Leave home", doc.ends.out, (v) => setEnd("out", v))}
      </div>
      <ol className="space-y-3">
        {doc.stops.map((s, i) => (
          <li key={s.id} className="rounded-lg border border-nq-line px-3.5 py-3">
            <div className="flex flex-wrap items-end gap-x-[18px] gap-y-3">
              <p className="w-full text-sm font-medium">
                Stop {i + 1}
                {!view.canEdit && s.place ? `: ${s.place}` : ""}
              </p>
              {view.canEdit ? (
                <>
                  <label className="w-full space-y-1.5 sm:w-[240px]">
                    <span className="nq-label">Place</span>
                    <Input value={s.place} onChange={(e) => setStop(s.id, { place: e.target.value })} maxLength={200} className="bg-white" />
                  </label>
                  <label className="w-full space-y-1.5 sm:w-[340px]">
                    <span className="nq-label">Address</span>
                    <Input value={s.address} onChange={(e) => setStop(s.id, { address: e.target.value })} maxLength={300} className="bg-white" />
                  </label>
                </>
              ) : (
                <Known label="Address" value={s.address} empty="Not said" wide />
              )}
              {time("Arrive", s.arrive, (v) => setStop(s.id, { arrive: v }))}
              {time("Leave", s.leave, (v) => setStop(s.id, { leave: v }))}
              {view.canEdit && (
                <Button type="button" variant="ghost" size="sm" onClick={() => update((d) => ({ ...d, stops: d.stops.filter((x) => x.id !== s.id) }))} aria-label={`Remove stop ${i + 1}`}>
                  <X className="size-4" strokeWidth={1.75} /> Remove
                </Button>
              )}
            </div>
          </li>
        ))}
      </ol>
      {view.canEdit && (
        <Button type="button" variant="outline" size="sm" onClick={() => update((d) => ({ ...d, stops: [...d.stops, { id: newRowId(), place: "", address: "", arrive: "", leave: "" }] }))}>
          <Plus className="size-4" strokeWidth={1.75} /> Add a stop
        </Button>
      )}
      <div className="flex flex-wrap items-end gap-x-[18px] gap-y-3">
        <p className="w-full text-sm">
          <span className="font-medium">End.</span> {home}
        </p>
        {time("Back home", doc.ends.back, (v) => setEnd("back", v))}
        <Known label="Duration" value={duration(doc.ends.out, doc.ends.back)} empty="From the two times" />
      </div>
      <RaFiles kind="files" label={mapLabel} files={doc.files.map as FileAnswer[]} onChange={(files) => update((d) => ({ ...d, files: { ...d.files, map: files } }))} onUpload={onUpload} view={view} />
    </div>
  );
}

export function RaTransport({
  type,
  file,
  doc,
  update,
  view,
  dirty,
  today,
  onConfirm,
  confirming,
}: {
  type: TypeKey;
  file: RaFile;
  doc: RaDoc;
  update: Update;
  view: ViewContext;
  dirty: boolean;
  today: string;
  onConfirm: (checked: boolean) => void;
  confirming: boolean;
}) {
  const answer = (key: string) => (typeof doc.answers[key] === "string" ? (doc.answers[key] as string) : "");
  const set = (key: string, value: AnswerValue | undefined) => update((d) => ({ ...d, answers: { ...d.answers, [key]: value as AnswerValue } }));
  const fields = fieldsOf(type, "transport");
  const [means, ...rest] = fields;
  const byCar = (answer("means") || "car") === "car";
  const restraints = needsRestraints(type, doc.answers);
  const { vehicles, seats } = file.educator;
  const vehicle = vehicles.find((v) => v.id === answer("vehicle"));
  const shownSeats = seats.filter((s) => !vehicle || !s.vehicleIds.length || s.vehicleIds.includes(vehicle.id));
  const day = (d: string) => formatDate(d, view.dateFormat, view.timeZone);
  const expiring = (label: string, date: string) =>
    date ? (
      <span className={date < today ? "font-medium text-nq-bad" : undefined}>
        {label} {date < today ? "expired " : "expires "}
        {day(date)}
      </span>
    ) : null;
  // Once the educator has signed, the box stays as it was.
  const locked = !file.isEducator || file.status !== "draft" || file.signatures.some((s) => s.role === "educator");

  return (
    <div className="space-y-4">
      <RaFields fields={[means]} answers={doc.answers} onChange={set} view={view} full={["means"]} />
      {restraints && (
        <>
          {byCar && (
            <div className="space-y-1.5">
              <label className="nq-label" htmlFor="ra-vehicle">
                Vehicle
              </label>
              {view.canEdit ? (
                <select id="ra-vehicle" value={answer("vehicle")} onChange={(e) => set("vehicle", e.target.value)} className={`${selectClass} sm:w-[340px]`}>
                  <option value="">{vehicles.length ? "Choose…" : "No vehicles in Transport yet"}</option>
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                      {v.registration ? ` (${v.registration})` : ""}
                    </option>
                  ))}
                </select>
              ) : (
                <p className="nq-value w-fit text-sm">{vehicle ? `${vehicle.label}${vehicle.registration ? ` (${vehicle.registration})` : ""}` : "Not said"}</p>
              )}
              {vehicle && (
                <p className="flex flex-wrap gap-x-4 text-xs text-nq-ink3">
                  {expiring("Registration", vehicle.registrationExpires)}
                  {expiring("Insurance", vehicle.insuranceExpires)}
                </p>
              )}
              {!vehicles.length && <p className="text-xs text-nq-ink3">Vehicles and car seats are added in Master Data → Transport.</p>}
            </div>
          )}
          <div>
            <p className="nq-label mb-1">Car seats (from Transport)</p>
            {shownSeats.length === 0 ? (
              <p className="text-[13px] text-nq-ink3">No car seats in Transport yet.</p>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-nq-line">
                <table className="w-full min-w-[640px] text-[13px]">
                  <thead className="bg-nq-page text-left text-nq-ink3">
                    <tr>
                      {["Car seat", "Type", "AS/NZS 1754", "Fitted by an authorised fitter", "Expires"].map((h) => (
                        <th key={h} className="px-3 py-1.5 font-normal">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {shownSeats.map((s) => (
                      <tr key={s.id} className="border-t border-nq-line">
                        <td className="px-3 py-1.5">{s.label}</td>
                        <td className="px-3 py-1.5">{s.type}</td>
                        <td className={`px-3 py-1.5 ${s.standard === "No" ? "font-medium text-nq-bad" : ""}`}>{s.standard}</td>
                        <td className="px-3 py-1.5">{s.fitted}</td>
                        <td className={`px-3 py-1.5 ${s.expires && s.expires < today ? "font-medium text-nq-bad" : ""}`}>{s.expires ? day(s.expires) : ""}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          <div className="space-y-1.5">
            <label className="nq-label" htmlFor="ra-restraints">
              Restraints
            </label>
            {view.canEdit ? (
              <textarea id="ra-restraints" value={answer("restraints_text") || RESTRAINTS_TEXT} onChange={(e) => set("restraints_text", e.target.value)} className={textareaClass} />
            ) : (
              <p className="nq-value text-sm">{answer("restraints_text") || RESTRAINTS_TEXT}</p>
            )}
          </div>
          <div className="rounded-lg border border-nq-line2 bg-nq-page px-4 py-3">
            <label className="flex items-start gap-2.5 text-sm">
              <input
                type="checkbox"
                checked={Boolean(file.restraints)}
                disabled={locked || dirty || confirming}
                onChange={(e) => onConfirm(e.target.checked)}
                className="mt-0.5 size-4 shrink-0 accent-nq-acc"
              />
              <span className="font-medium">Yes, seatbelt and restraint requirements are met</span>
            </label>
            <p className="mt-1 pl-6 text-xs text-nq-ink3">
              {file.restraints
                ? `Confirmed by ${file.restraints.byName} on ${formatDate(new Date(file.restraints.at), view.dateFormat, view.timeZone)}.`
                : !file.isEducator
                  ? "Only the educator ticks this, and cannot sign without it."
                  : dirty
                    ? "Save your changes first."
                    : "You cannot sign without it."}
            </p>
          </div>
        </>
      )}
      <RaFields
        fields={rest.map((f) => (f.key === "boarding" ? { ...f, help: BOARDING_HINT } : f))}
        answers={doc.answers}
        onChange={set}
        view={view}
        full={["boarding"]}
      />
    </div>
  );
}
