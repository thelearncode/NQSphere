import { NEEDS, RELATIONSHIPS, TICKS, daysText } from "@/lib/children/types";

// The history of a child (docs/base-ninos-padres.md, "Historial"; Irene, 19/12/2026: "no veo el historial, o sea, quién
// lo creó por ejemplo y cuándo"). The database writes one row of public.record_log for every change of the child, of
// Cared for by, of the people, of the documents it needs and of the registration form (only WHICH questions changed,
// never their answers: the log is not a second copy of personal data). Here each row is turned into a sentence.

export type ChildLogRow = {
  id: number;
  at: string;
  byName: string | null;
  table: "children" | "child_care" | "child_contacts" | "child_needs" | "child_forms" | string;
  operation: "INSERT" | "UPDATE" | "DELETE";
  label: string | null;
  oldRow: Record<string, unknown> | null;
  newRow: Record<string, unknown> | null;
};

const text = (v: unknown) => (typeof v === "string" ? v : "");
const bool = (v: unknown) => v === true;
const prettify = (key: string) => {
  const s = key.replace(/_/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
};

/** Cared for by, in a few words: "Helen, Mon and Tue, 7:30–17:30, from 01/12/2026 until 30/06/2027". */
function careText(row: Record<string, unknown>, who: string, f: (day: string) => string): string {
  const days = Array.isArray(row.days) ? (row.days as string[]) : [];
  const hours = [text(row.start_time), text(row.end_time)].map((t) => t.slice(0, 5).replace(/^0/, ""));
  return [
    who,
    daysText(days) || null,
    hours[0] || hours[1] ? `${hours[0] || "?"}–${hours[1] || "?"}` : null,
    text(row.starts_on) ? `from ${f(text(row.starts_on))}` : null,
    text(row.ends_on) ? `until ${f(text(row.ends_on))}` : null,
  ]
    .filter(Boolean)
    .join(", ");
}

const relationship = (row: Record<string, unknown>) =>
  row.relationship === "other"
    ? text(row.relationship_other) || "Other"
    : (RELATIONSHIPS.find((r) => r.key === row.relationship)?.label ?? "");

const LEAVING: Record<string, string> = {
  waiting: "waiting for approval",
  approved: "approved",
  changes_requested: "sent back",
  rejected: "not approved",
};

/** What a row says, in English, with the dates as the person reads them. */
export function describeLog(r: ChildLogRow, f: (day: string) => string): string {
  const row = r.newRow ?? r.oldRow ?? {};
  const who = r.label || "Someone";
  switch (r.table) {
    case "children": {
      if (r.operation === "INSERT") return "Child added";
      if (typeof row.archived === "boolean") return row.archived ? "Child archived" : "Child restored";
      const day = text(row.leaving_last_day);
      return `Leaving${day ? ` on ${f(day)}` : ""}: ${LEAVING[text(row.leaving_status)] ?? "changed"}${
        text(row.leaving_reason) ? `. ${text(row.leaving_reason)}` : ""
      }`;
    }
    case "child_care": {
      if (r.operation === "DELETE") return `Cared for by removed: ${careText(row, who, f)}`;
      if (r.operation === "INSERT") return `Cared for by added: ${careText(row, who, f)}`;
      return `Cared for by changed: ${careText(row, who, f)}`;
    }
    case "child_contacts": {
      const rel = relationship(row);
      if (r.operation === "DELETE") return `Person removed: ${who}${rel ? ` (${rel})` : ""}`;
      if (r.operation === "INSERT") {
        const ticks: string[] = TICKS.filter((t) => bool(row[t.key])).map((t) => t.short);
        if (bool(row.must_not_collect)) ticks.push("Must not collect");
        return `Person added: ${who}${rel ? ` (${rel})` : ""}${ticks.length ? `. ${ticks.join(", ")}` : ""}`;
      }
      const old = r.oldRow ?? {};
      const changes: string[] = [];
      if (relationship(old) !== rel) changes.push(`relationship ${rel}`);
      if (bool(old.lives_with) !== bool(row.lives_with)) changes.push(`lives with the child ${bool(row.lives_with) ? "yes" : "no"}`);
      for (const t of TICKS) if (bool(old[t.key]) !== bool(row[t.key])) changes.push(`${t.short} ${bool(row[t.key]) ? "yes" : "no"}`);
      if (bool(old.must_not_collect) !== bool(row.must_not_collect)) changes.push(`Must not collect ${bool(row.must_not_collect) ? "yes" : "no"}`);
      return `Person changed: ${who}${changes.length ? `. ${changes.join(", ")}` : ""}`;
    }
    case "child_needs": {
      const label = NEEDS.find((n) => n.key === row.need)?.label ?? text(row.need);
      if (r.operation === "INSERT") return `Needs ${label}`;
      return `No longer needs ${label}${text(row.ended_reason) ? `: ${text(row.ended_reason)}` : ""}`;
    }
    case "child_forms": {
      const changed = Array.isArray(row.changed) ? (row.changed as string[]) : [];
      return `Child Registration Form changed${changed.length ? `: ${changed.map(prettify).join(", ")}` : ""}`;
    }
    default:
      return `${r.operation} ${r.table}`;
  }
}

