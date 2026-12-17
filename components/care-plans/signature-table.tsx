// The signatures table of an acknowledgement (docs/base-parent-requirements.md; Irene, 23/11/2026: each one signs in
// their own row). It is part of the document, not a list.

export type SignatureRow = {
  who: string;
  /** Under the name, in orange: "Your turn". */
  note?: string;
  cell: React.ReactNode;
  date?: string;
};

export function SignatureTable({ rows }: { rows: SignatureRow[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-[13px]">
        <thead>
          <tr className="border-b border-nq-line2 bg-nq-page text-left text-xs text-nq-ink2">
            <th className="w-1/3 px-2.5 py-2 font-medium">Who</th>
            <th className="px-2.5 py-2 font-medium">Signature</th>
            <th className="w-28 px-2.5 py-2 font-medium">Date</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.who} className="border-b border-nq-line align-middle last:border-0">
              <th scope="row" className="px-2.5 py-2.5 text-left font-normal">
                {r.who}
                {r.note && <span className="block text-xs text-nq-warn">{r.note}</span>}
              </th>
              <td className="px-2.5 py-2.5">{r.cell}</td>
              <td className="px-2.5 py-2.5 text-nq-ink2">{r.date ?? ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const later = (text: string) => <span className="text-xs text-nq-ink3">{text}</span>;
