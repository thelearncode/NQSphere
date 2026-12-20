import { FileText } from "lucide-react";

/** The photos (small, they open big) and files that show a to do was done. Links signed by the server. */
export function Thumbs({ files }: { files: { url: string; name: string; type: string }[] }) {
  if (!files.length) return null;
  return (
    <div className="mt-1.5 flex flex-wrap gap-1.5">
      {files.map((p) => (
        <a key={p.url} href={p.url} target="_blank" rel="noreferrer" title={p.name}>
          {p.type.startsWith("image/") ? (
            // eslint-disable-next-line @next/next/no-img-element -- a signed link of the private bucket
            <img src={p.url} alt={p.name} className="size-12 rounded-md border border-nq-line object-cover" />
          ) : (
            <span className="flex size-12 flex-col items-center justify-center gap-0.5 rounded-md border border-nq-line bg-nq-page px-0.5 text-center text-[10px] text-nq-ink3">
              <FileText className="size-4" strokeWidth={1.5} />
              <span className="line-clamp-1 break-all">{p.name}</span>
            </span>
          )}
        </a>
      ))}
    </div>
  );
}
