// How the state of a design is shown. Nothing is stored: it comes from what is published and what is in draft
// (docs/base-formularios.md). Pure: used by the pages of Platform -> Forms and Master Data -> Forms.

export type Tone = "neutral" | "accent" | "ok" | "warn" | "bad";

export function designStatus(row: { service_id: string | null; content: unknown; draft: unknown; version: number }): {
  label: string;
  tone: Tone;
} {
  if (row.content === null) {
    return row.service_id ? { label: "Assigned · not published yet", tone: "warn" } : { label: "Draft", tone: "neutral" };
  }
  const base = row.service_id ? "Published · own copy" : `Published · v${row.version}`;
  return row.draft !== null ? { label: `${base} · changes in draft`, tone: "accent" } : { label: base, tone: "ok" };
}
