import { checkAnswers } from "@/lib/forms/answers";
import { newRowId, ROW_ID } from "@/lib/forms/table";
import type { Answers, FormContent } from "@/lib/forms/types";
import type { StoredFile } from "@/lib/files/upload";
import { allFields } from "@/lib/risk/fields";
import { levelOf, KID_KEYS, raType, type RaCheck, type RaDoc, type RaRow, type RaStop, type TypeKey } from "@/lib/risk/types";

// What the screen sends, over what is kept (docs/base-risk-assessments.md). The server decides what may change: the
// required lines stay as they are (Irene, 23/12/2026), the template's own words are kept to measure what is hers, and a
// line of the template is not deleted (it is marked not applicable, with why).

const MAX = { rows: 100, controls: 30, stops: 20, own: 50, files: 10 } as const;
const TIME = /^([01]?\d|2[0-3]):[0-5]\d$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const object = (v: unknown): Record<string, unknown> => (typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const time = (v: unknown) => (typeof v === "string" && TIME.test(v.trim()) ? v.trim() : "");

function rowText(input: Record<string, unknown>) {
  return {
    area: str(input.area, 200),
    hazard: str(input.hazard, 500),
    injury: str(input.injury, 300),
    who: str(input.who, 100),
    when: str(input.when, 100),
    controls: list(input.controls)
      .map((c) => str(c, 500))
      .filter(Boolean)
      .slice(0, MAX.controls),
  };
}

const rating = (v: unknown, fallback: string) => (typeof v === "string" && levelOf(v) ? v : fallback);

function mergeRows(stored: RaRow[], incoming: unknown): RaRow[] | string {
  const kept = new Map(stored.map((r) => [r.id, r]));
  const out: RaRow[] = [];
  const seen = new Set<string>();
  for (const raw of list(incoming)) {
    const input = object(raw);
    const id = typeof input.id === "string" && ROW_ID.test(input.id) ? input.id : "";
    if (id && seen.has(id)) continue;
    const before = kept.get(id);
    if (before?.required) {
      out.push(before);
      seen.add(before.id);
      continue;
    }
    const text = rowText(input);
    if (!text.area || !text.controls.length) return "Every line needs its activity and at least one control.";
    const na = str(input.na, 500);
    const next: RaRow = {
      id: before?.id ?? (id || newRowId()),
      ...text,
      before: rating(input.before, before?.before ?? "P3"),
      after: rating(input.after, before?.after ?? "U3"),
      ...(before?.here ? { here: before.here } : {}),
      ...(before?.applies ? { applies: before.applies } : {}),
      ...(before?.base ? { base: before.base } : {}),
      ...(before ? (before.added ? { added: before.added } : {}) : { added: input.added === "ai" ? ("ai" as const) : ("you" as const) }),
      ...(na ? { na } : {}),
    };
    seen.add(next.id);
    out.push(next);
  }
  // A line of the template or of the service that the screen did not send stays.
  for (const r of stored) if (!seen.has(r.id) && !r.added) out.push(r);
  if (out.length > MAX.rows) return `At most ${MAX.rows} lines.`;
  return out;
}

function mergeChecklist(stored: RaCheck[], incoming: unknown): RaCheck[] {
  const sent = new Map(list(incoming).map((c) => [str(object(c).id, 40), object(c)]));
  const fixed = stored.filter((c) => !c.own).map((c) => (sent.has(c.id) ? { ...c, on: sent.get(c.id)!.on === true } : c));
  const own = [...sent.values()]
    .filter((c) => c.own === true)
    .map((c) => ({ id: typeof c.id === "string" && ROW_ID.test(c.id) ? c.id : newRowId(), text: str(c.text, 200), on: c.on === true, own: true }))
    .filter((c) => c.text && !fixed.some((f) => f.id === c.id))
    .slice(0, MAX.own);
  return [...fixed, ...own];
}

function stops(incoming: unknown): RaStop[] {
  return list(incoming)
    .map((raw) => {
      const s = object(raw);
      return {
        id: typeof s.id === "string" && ROW_ID.test(s.id) ? s.id : newRowId(),
        place: str(s.place, 200),
        address: str(s.address, 300),
        arrive: time(s.arrive),
        leave: time(s.leave),
      };
    })
    .filter((s) => s.place || s.address || s.arrive || s.leave)
    .slice(0, MAX.stops);
}

function files(incoming: unknown, folder: string): StoredFile[] {
  return list(incoming)
    .map((raw) => {
      const f = object(raw);
      return { path: str(f.path, 500), name: str(f.name, 200), size: Number(f.size) || 0, type: str(f.type, 100) };
    })
    .filter((f) => f.path.startsWith(folder) && !f.path.includes(".."))
    .slice(0, MAX.files);
}

export function mergeDraft(type: TypeKey, stored: RaDoc, incoming: unknown, serviceId: string): { ok: true; doc: RaDoc } | { ok: false; error: string } {
  const input = object(incoming);
  const fields = allFields(type, raType(type)?.sections ?? []);
  const content: FormContent = { v: 1, sections: [{ key: "all", title: "", fields: fields.map((f) => ({ ...f, required: false })) }] };
  const sent = object(input.answers);
  const checked = checkAnswers(content, sent, {}, serviceId);
  if (!checked.ok) return { ok: false, error: checked.error };
  const answers: Answers = { ...checked.answers };
  // Not questions of a design: the educator's data (from her record), what the place asks of the ratio (from the
  // library), the vehicle and the restraints text.
  for (const key of ["educator_name", "educator_address", "ratio"]) if (stored.answers[key]) answers[key] = stored.answers[key];
  const vehicle = str(sent.vehicle, 40);
  if (UUID.test(vehicle)) answers.vehicle = vehicle;
  const restraints = str(sent.restraints_text, 2000);
  if (restraints) answers.restraints_text = restraints;

  const rows = mergeRows(stored.rows, input.rows);
  if (typeof rows === "string") return { ok: false, error: rows };

  const kids: RaDoc["kids"] = {};
  for (const key of KID_KEYS) {
    const text = str(object(input.kids)[key], 2000);
    if (text) kids[key] = text;
  }

  const folder = `${serviceId}/risk-assessments/`;
  const ends = object(input.ends);
  const sentFiles = object(input.files);
  return {
    ok: true,
    doc: {
      v: 1,
      answers,
      seed: stored.seed,
      stops: stops(input.stops),
      ends: { out: time(ends.out), back: time(ends.back) },
      rows,
      kids,
      checklist: mergeChecklist(stored.checklist, input.checklist),
      goNoGo: stored.goNoGo,
      files: { map: files(sentFiles.map, folder), photos: files(sentFiles.photos, folder) },
    },
  };
}
