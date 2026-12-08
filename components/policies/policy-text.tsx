import { RichTextView } from "@/components/rich-text/rich-text-view";
import type { Part } from "@/lib/policies/types";

/**
 * What closes every policy, as in the Word of the service: its dates and what changed. The app writes it from the data
 * of the version, so it is never typed twice.
 */
export function PolicyDates({ effective, review, amendments }: { effective: string; review: string | null; amendments: string }) {
  const rows = [
    ["Effective date", effective],
    ["Review due", review ?? "—"],
    ["Amendments", amendments || "—"],
  ];
  return (
    <dl className="mt-6 break-inside-avoid border-t border-nq-line text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="flex gap-3 border-b border-nq-line py-1.5">
          <dt className="w-32 shrink-0 font-medium">{label}</dt>
          <dd className="min-w-0 whitespace-pre-line">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** The text of a version, section by section, with the numbering of the manuals. No hooks: server and client. */
export function PolicyText({ parts, empty = "Nothing is written yet." }: { parts: Part[]; empty?: string }) {
  if (!parts.length) return <p className="text-[13px] text-nq-ink3">{empty}</p>;
  return (
    <div className="space-y-5">
      {parts.map((p, i) => (
        <section key={p.s ?? i}>
          {p.t && (
            <h2 className="mb-2 border-b border-nq-line pb-1.5 text-xs font-medium uppercase tracking-wide text-nq-ink3">{p.t}</h2>
          )}
          <RichTextView doc={p.d} links={{}} className="nq-clauses space-y-2 text-sm leading-relaxed text-nq-ink" />
        </section>
      ))}
    </div>
  );
}
