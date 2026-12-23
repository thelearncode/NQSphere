import { extensionOf, type SharedItem } from "@/lib/shared-files/types";

// The icons of Shared Files, like the ones of Windows (docs/mockups/nqsphere-shared-files.html).

const COLOURS: Record<string, [string, string]> = {
  pdf: ["#8E3B63", "PDF"],
  doc: ["#2B579A", "W"],
  docx: ["#2B579A", "W"],
  xls: ["#217346", "X"],
  xlsx: ["#217346", "X"],
  csv: ["#217346", "X"],
  ppt: ["#8A5A2B", "P"],
  pptx: ["#8A5A2B", "P"],
  mp4: ["#5B4BB7", "▶"],
  mov: ["#5B4BB7", "▶"],
  webm: ["#5B4BB7", "▶"],
  txt: ["#4F6377", "TXT"],
};
const PICTURES = ["jpg", "jpeg", "png", "webp", "gif"];

export function ItemIcon({ item, size }: { item: Pick<SharedItem, "kind" | "name">; size: number }) {
  if (item.kind === "folder") {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" className="shrink-0" aria-hidden>
        <path d="M2 7a2 2 0 0 1 2-2h8l3 3h13a2 2 0 0 1 2 2v4H2z" fill="#D29E1E" />
        <path d="M2 11h28v14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z" fill="#F7CF57" />
      </svg>
    );
  }
  const ext = item.kind === "link" ? "link" : extensionOf(item.name);
  const picture = PICTURES.includes(ext);
  const [colour, letters] = ext === "link" ? ["#185FA5", "↗"] : (COLOURS[ext] ?? ["#6B6A64", ""]);
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className="shrink-0" aria-hidden>
      <path d="M7 2h13l7 7v19a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" fill="#fff" stroke="#B9B8B2" />
      <path d="M20 2v5a2 2 0 0 0 2 2h5" fill="#EFEEE9" stroke="#B9B8B2" />
      {picture ? (
        <>
          <rect x="8" y="14" width="16" height="12" rx="1" fill="#137A72" />
          <circle cx="13" cy="18" r="1.7" fill="#fff" />
          <path d="M8 26l6-6 3 3 3-3 4 6z" fill="#BFE3DF" />
        </>
      ) : (
        <>
          <rect x="2" y="16" width="21" height="11" rx="2" fill={colour} />
          <text x="12.5" y="24.3" fontSize={letters.length > 1 ? 7 : 9} fontWeight="700" fill="#fff" textAnchor="middle" fontFamily="Segoe UI, Arial">
            {letters}
          </text>
        </>
      )}
    </svg>
  );
}
