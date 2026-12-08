// Text with format, for every screen that writes more than a line: Noticeboard first, Helpdesk and Ideas later
// (docs/base-updates.md, "Plan técnico" point 3; Irene, 05/12/2026: bold, italic, underline, bullets, numbered list,
// link and image). Pieza común.
// It is kept as the editor's structure (JSON), never as HTML: the app draws it with its own code
// (components/rich-text/rich-text-view.tsx), which only knows these few things, so nothing dangerous can get in.
// cleanDoc is the gate: everything that is saved goes through it on the server.

export type RichMark = { type: "bold" | "italic" | "underline" } | { type: "link"; attrs: { href: string } };

export type RichNode =
  | { type: "doc"; content: RichNode[] }
  | { type: "paragraph"; content?: RichNode[] }
  | { type: "bulletList"; content: RichNode[] }
  | { type: "orderedList"; attrs?: { start?: number; type?: "a" | "i" }; content: RichNode[] }
  // Only in documents (Policies; docs/base-policies.md): a subheading and tables.
  | { type: "heading"; attrs: { level: 3 }; content?: RichNode[] }
  | { type: "table"; content: RichNode[] }
  | { type: "tableRow"; content: RichNode[] }
  | { type: "tableCell" | "tableHeader"; attrs?: { colspan?: number; rowspan?: number }; content: RichNode[] }
  | { type: "listItem"; content: RichNode[] }
  | { type: "text"; text: string; marks?: RichMark[] }
  | { type: "hardBreak" }
  // path: where the picture is kept in the private bucket. The link to see it is made when the text is read.
  | { type: "image"; attrs: { path: string; alt?: string } };

export type RichDoc = { type: "doc"; content: RichNode[] };

export const EMPTY_DOC: RichDoc = { type: "doc", content: [] };

/** At most this many characters of text and pictures in one text. */
export const RICH_TEXT_MAX = 20000;
export const RICH_IMAGES_MAX = 10;
/** A long document (a section of a policy) holds more than a message. */
export const RICH_DOCUMENT_MAX = 100000;

const SAFE_LINK = /^(https?:\/\/|mailto:)/i;

/** A link that can be followed: http, https or mailto. A bare "www.x.com" gets https://. Anything else: null. */
export function safeHref(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  let href = raw.trim();
  if (!href || href.length > 2000) return null;
  if (/^www\./i.test(href)) href = `https://${href}`;
  return SAFE_LINK.test(href) ? href : null;
}

type Clean = { doc: RichDoc; text: string; images: string[] };

/**
 * The text as it may be saved: only the known nodes and marks, links only http/https/mailto, pictures only from
 * `imagePrefix` (the folder of the service). Also gives the plain text (to search, and for the email) and the pictures.
 */
export function cleanDoc(raw: unknown, imagePrefix: string, options: { document?: boolean } = {}): Clean {
  const max = options.document ? RICH_DOCUMENT_MAX : RICH_TEXT_MAX;
  const images: string[] = [];
  const lines: string[] = [];
  let line = "";
  const flush = () => {
    if (line.trim()) lines.push(line.trim());
    line = "";
  };

  const marksOf = (raw: unknown): RichMark[] | undefined => {
    if (!Array.isArray(raw)) return undefined;
    const out: RichMark[] = [];
    for (const m of raw) {
      const type = (m as { type?: unknown })?.type;
      if (type === "bold" || type === "italic" || type === "underline") {
        if (!out.some((x) => x.type === type)) out.push({ type });
      } else if (type === "link") {
        const href = safeHref((m as { attrs?: { href?: unknown } }).attrs?.href);
        if (href && !out.some((x) => x.type === "link")) out.push({ type: "link", attrs: { href } });
      }
    }
    return out.length ? out : undefined;
  };

  const inline = (list: unknown): RichNode[] => {
    const out: RichNode[] = [];
    for (const n of Array.isArray(list) ? list : []) {
      const node = n as { type?: unknown; text?: unknown; marks?: unknown; attrs?: { path?: unknown; alt?: unknown } };
      if (node.type === "text" && typeof node.text === "string" && node.text) {
        const text = node.text.slice(0, max);
        const marks = marksOf(node.marks);
        out.push(marks ? { type: "text", text, marks } : { type: "text", text });
        line += text;
      } else if (node.type === "hardBreak") {
        out.push({ type: "hardBreak" });
        line += " ";
      } else if (node.type === "image") {
        const img = image(node.attrs);
        if (img) out.push(img);
      }
    }
    return out;
  };

  const image = (attrs: { path?: unknown; alt?: unknown } | undefined): RichNode | null => {
    const path = attrs?.path;
    if (typeof path !== "string" || !path.startsWith(imagePrefix) || path.includes("..")) return null;
    if (images.length >= RICH_IMAGES_MAX) return null;
    images.push(path);
    const alt = typeof attrs?.alt === "string" ? attrs.alt.slice(0, 200) : "";
    return { type: "image", attrs: alt ? { path, alt } : { path } };
  };

  const blocks = (list: unknown, depth: number): RichNode[] => {
    const out: RichNode[] = [];
    if (depth > 6) return out;
    for (const n of Array.isArray(list) ? list : []) {
      const node = n as {
        type?: unknown;
        content?: unknown;
        attrs?: { start?: unknown; type?: unknown; path?: unknown; alt?: unknown };
      };
      if (options.document && node.type === "heading") {
        const content = inline(node.content);
        if (content.length) out.push({ type: "heading", attrs: { level: 3 }, content });
        flush();
      } else if (options.document && node.type === "table") {
        const table = tableOf(node.content, depth);
        if (table) out.push(table);
      } else if (node.type === "paragraph") {
        const content = inline(node.content);
        out.push(content.length ? { type: "paragraph", content } : { type: "paragraph" });
        flush();
      } else if (node.type === "image") {
        const img = image(node.attrs);
        if (img) out.push(img);
      } else if (node.type === "bulletList" || node.type === "orderedList") {
        const items: RichNode[] = [];
        for (const it of Array.isArray(node.content) ? node.content : []) {
          if ((it as { type?: unknown })?.type !== "listItem") continue;
          const content = blocks((it as { content?: unknown }).content, depth + 1);
          if (content.length) items.push({ type: "listItem", content });
        }
        if (!items.length) continue;
        if (node.type === "bulletList") out.push({ type: "bulletList", content: items });
        else {
          const start = Number(node.attrs?.start);
          const attrs: { start?: number; type?: "a" | "i" } = {};
          if (Number.isInteger(start) && start > 1 && start < 10000) attrs.start = start;
          if (options.document && (node.attrs?.type === "a" || node.attrs?.type === "i")) attrs.type = node.attrs.type;
          out.push(
            Object.keys(attrs).length ? { type: "orderedList", attrs, content: items } : { type: "orderedList", content: items },
          );
        }
      }
    }
    return out;
  };

  const span = (v: unknown) => {
    const n = Number(v);
    return Number.isInteger(n) && n > 1 && n <= 50 ? n : undefined;
  };
  function tableOf(list: unknown, depth: number): RichNode | null {
    const rows: RichNode[] = [];
    for (const r of Array.isArray(list) ? list : []) {
      const row = r as { type?: unknown; content?: unknown };
      if (row?.type !== "tableRow") continue;
      const cells: RichNode[] = [];
      for (const c of Array.isArray(row.content) ? row.content : []) {
        const cell = c as { type?: unknown; content?: unknown; attrs?: { colspan?: unknown; rowspan?: unknown } };
        if (cell?.type !== "tableCell" && cell?.type !== "tableHeader") continue;
        const inside = blocks(cell.content, depth + 1);
        const attrs: { colspan?: number; rowspan?: number } = {};
        const colspan = span(cell.attrs?.colspan);
        const rowspan = span(cell.attrs?.rowspan);
        if (colspan) attrs.colspan = colspan;
        if (rowspan) attrs.rowspan = rowspan;
        cells.push({
          type: cell.type,
          ...(Object.keys(attrs).length ? { attrs } : {}),
          content: inside.length ? inside : [{ type: "paragraph" }],
        });
      }
      if (cells.length) rows.push({ type: "tableRow", content: cells });
    }
    return rows.length ? { type: "table", content: rows } : null;
  }

  const content = blocks((raw as { content?: unknown } | null)?.content, 0);
  flush();
  // Empty paragraphs at the end are not kept.
  while (content.length && content[content.length - 1].type === "paragraph" && !("content" in content[content.length - 1]))
    content.pop();
  return { doc: { type: "doc", content }, text: lines.join("\n").slice(0, max), images };
}

/** The pictures of a text that was already saved (for the links to see them). */
export function imagesOf(doc: unknown, imagePrefix: string): string[] {
  return cleanDoc(doc, imagePrefix).images;
}

/** True when there is nothing written and no picture. */
export function isEmptyDoc(doc: RichDoc): boolean {
  return doc.content.length === 0;
}
