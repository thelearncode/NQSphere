import { Fragment } from "react";
import type { RichDoc, RichMark, RichNode } from "@/lib/rich-text/doc";
import { safeHref } from "@/lib/rich-text/doc";

// Draws a text with format (lib/rich-text/doc.ts) with React elements: never HTML from the text itself. Pieza común.
// `links`: the signed links of its pictures (path -> url), made by the server after reading the record.

function withMarks(text: string, marks: RichMark[] | undefined, key: string): React.ReactNode {
  let out: React.ReactNode = text;
  for (const m of marks ?? []) {
    if (m.type === "bold") out = <strong className="font-semibold">{out}</strong>;
    else if (m.type === "italic") out = <em>{out}</em>;
    else if (m.type === "underline") out = <u>{out}</u>;
  }
  const link = marks?.find((m): m is Extract<RichMark, { type: "link" }> => m.type === "link");
  const href = link ? safeHref(link.attrs.href) : null;
  if (href) {
    out = (
      <a href={href} target="_blank" rel="noopener noreferrer nofollow" className="text-nq-acc underline underline-offset-2">
        {out}
      </a>
    );
  }
  return <Fragment key={key}>{out}</Fragment>;
}

function Node({ node, links, k }: { node: RichNode; links: Record<string, string>; k: string }): React.ReactNode {
  switch (node.type) {
    case "paragraph":
      return (
        <p key={k} className="min-h-[1.5em]">
          {(node.content ?? []).map((c, i) => (
            <Node key={i} node={c} links={links} k={`${k}.${i}`} />
          ))}
        </p>
      );
    case "bulletList":
      return (
        <ul key={k} className="list-disc space-y-0.5 pl-6">
          {node.content.map((c, i) => (
            <Node key={i} node={c} links={links} k={`${k}.${i}`} />
          ))}
        </ul>
      );
    case "orderedList":
      return (
        <ol
          key={k}
          start={node.attrs?.start}
          type={node.attrs?.type}
          // Where the numbering of a policy goes on from (.nq-clauses in globals.css).
          style={node.attrs?.start ? ({ "--nq-start": node.attrs.start - 1 } as React.CSSProperties) : undefined}
          className="list-decimal space-y-0.5 pl-6"
        >
          {node.content.map((c, i) => (
            <Node key={i} node={c} links={links} k={`${k}.${i}`} />
          ))}
        </ol>
      );
    case "heading":
      return (
        <h3 key={k} className="pt-1 text-sm font-semibold">
          {(node.content ?? []).map((c, i) => (
            <Node key={i} node={c} links={links} k={`${k}.${i}`} />
          ))}
        </h3>
      );
    case "table":
      return (
        <div key={k} className="overflow-x-auto">
          <table className="nq-table">
            <tbody>
              {node.content.map((c, i) => (
                <Node key={i} node={c} links={links} k={`${k}.${i}`} />
              ))}
            </tbody>
          </table>
        </div>
      );
    case "tableRow":
      return (
        <tr key={k}>
          {node.content.map((c, i) => (
            <Node key={i} node={c} links={links} k={`${k}.${i}`} />
          ))}
        </tr>
      );
    case "tableCell":
    case "tableHeader": {
      const Cell = node.type === "tableHeader" ? "th" : "td";
      return (
        <Cell key={k} colSpan={node.attrs?.colspan} rowSpan={node.attrs?.rowspan}>
          {node.content.map((c, i) => (
            <Node key={i} node={c} links={links} k={`${k}.${i}`} />
          ))}
        </Cell>
      );
    }
    case "listItem":
      return (
        <li key={k}>
          {node.content.map((c, i) => (
            <Node key={i} node={c} links={links} k={`${k}.${i}`} />
          ))}
        </li>
      );
    case "text":
      return withMarks(node.text, node.marks, k);
    case "hardBreak":
      return <br key={k} />;
    case "image": {
      const url = links[node.attrs.path];
      if (!url) return null;
      return (
        // eslint-disable-next-line @next/next/no-img-element -- a signed link of the private bucket, not a static image
        <img key={k} src={url} alt={node.attrs.alt ?? ""} className="my-2 block max-h-[480px] max-w-full rounded-lg" />
      );
    }
    default:
      return null;
  }
}

/** A text with format, as it reads. */
export function RichTextView({ doc, links, className }: { doc: RichDoc; links: Record<string, string>; className?: string }) {
  return (
    <div className={className ?? "space-y-2 text-sm leading-relaxed text-nq-ink"}>
      {doc.content.map((n, i) => (
        <Node key={i} node={n} links={links} k={String(i)} />
      ))}
    </div>
  );
}
