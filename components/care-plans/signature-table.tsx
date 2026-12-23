// The signatures of a document (docs/base-parent-requirements.md; Irene, 23/11/2026: each one signs for themselves), in
// one row: who it is and, under the name, the signature or what is still pending (Irene, 23/12/2026; docs/base-diseno.md
// "Formularios compactos"). One piece for the plans of the child and for the acknowledgements.

import { cn } from "@/lib/utils";

export type SignatureRow = {
  who: string;
  /** Next to the name, in orange: "Your turn". */
  note?: string;
  cell: React.ReactNode;
  date?: string;
  /** This one signs here: the cell is the box to draw in, not something to read. */
  pad?: boolean;
};

/** `read`: the sheet is being read, so each one is drawn like any other answer that is read. */
export function SignatureTable({ rows, read }: { rows: SignatureRow[]; read?: boolean }) {
  return (
    <div className="flex w-full flex-wrap items-start gap-x-10 gap-y-3.5">
      {rows.map((r) => (
        <div key={r.who} className={r.pad ? "w-full min-w-0 sm:w-[340px]" : "min-w-0 max-w-full"}>
          <p className={cn("nq-label mb-1", read && !r.pad && "nq-read")}>
            {r.who}
            {r.note && <span className="ml-1.5 text-xs font-normal text-nq-warn">{r.note}</span>}
          </p>
          {r.pad ? (
            r.cell
          ) : (
            <div className={cn("text-sm", read && "nq-value min-w-[152px]")}>
              {r.cell}
              {r.date && <span className="block text-xs text-nq-ink3">{r.date}</span>}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export const later = (text: string) => <span className="text-nq-ink3">{text}</span>;
