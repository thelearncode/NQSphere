// Reading a Word file (.docx), without any library (docs/base-policies.md, "Carga inicial"). Pure: it runs in the
// browser of who loads the manual (nothing is uploaded until they confirm) and in Node for the tests. A .docx is a zip
// with XML inside: this gives its paragraphs and tables in order, each paragraph with its heading level, its list
// (and the number Word shows, which is not written in the text) and its words with bold, italic, underline and links.

export type Run = { text: string; bold?: boolean; italic?: boolean; underline?: boolean; href?: string };

export type ListInfo = {
  /** 0 = first level. */
  level: number;
  /** "bullet", or how the number is written. */
  format: "bullet" | "number" | "letter" | "roman";
  /** The number Word gives it (1, 2, 3...). */
  value: number;
  /** What Word writes in front: "1.1", "a)". Empty for bullets. */
  label: string;
};

export type Paragraph = { type: "p"; heading: number | null; list: ListInfo | null; runs: Run[] };
export type Cell = { colspan: number; rowspan: number; paragraphs: Paragraph[] };
export type TableBlock = { type: "table"; rows: Cell[][] };
export type Block = Paragraph | TableBlock;

export type WordFile = { blocks: Block[]; pictures: number; textBoxes: number };

export const textOf = (p: Paragraph) => p.runs.map((r) => r.text).join("").replace(/\s+/g, " ").trim();

// ---------- zip ----------

async function inflate(data: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([data as Uint8Array<ArrayBuffer>]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** The files of a zip that `wanted` asks for, as text. */
async function unzip(bytes: Uint8Array, wanted: string[]): Promise<Map<string, string>> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = -1;
  for (let i = bytes.length - 22; i >= 0 && i >= bytes.length - 22 - 65535; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      end = i;
      break;
    }
  }
  if (end < 0) throw new Error("not a zip");
  const count = view.getUint16(end + 10, true);
  let at = view.getUint32(end + 16, true);
  const out = new Map<string, string>();
  const decoder = new TextDecoder("utf-8");
  for (let n = 0; n < count; n++) {
    if (view.getUint32(at, true) !== 0x02014b50) throw new Error("broken zip");
    const method = view.getUint16(at + 10, true);
    const size = view.getUint32(at + 20, true);
    const nameLength = view.getUint16(at + 28, true);
    const extraLength = view.getUint16(at + 30, true);
    const commentLength = view.getUint16(at + 32, true);
    const local = view.getUint32(at + 42, true);
    const name = decoder.decode(bytes.subarray(at + 46, at + 46 + nameLength));
    if (wanted.includes(name)) {
      const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
      const data = bytes.subarray(start, start + size);
      out.set(name, decoder.decode(method === 0 ? data : await inflate(data)));
    }
    at += 46 + nameLength + extraLength + commentLength;
  }
  return out;
}

// ---------- XML (what Word writes is regular: elements, attributes and text) ----------

type El = { name: string; attrs: Record<string, string>; children: (El | string)[] };

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const decode = (s: string) =>
  s.replace(/&(#x?[0-9a-fA-F]+|\w+);/g, (all, e: string) => {
    if (e[0] !== "#") return ENTITIES[e] ?? all;
    const code = e[1] === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
    return Number.isFinite(code) ? String.fromCodePoint(code) : all;
  });

function parseXml(xml: string): El {
  const root: El = { name: "", attrs: {}, children: [] };
  const stack: El[] = [root];
  const token = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[([\s\S]*?)\]\]>|<(\/?)([^\s/>]+)((?:\s+[^\s=]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/g;
  const attribute = /([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let m: RegExpExecArray | null;
  while ((m = token.exec(xml))) {
    const parent = stack[stack.length - 1];
    if (m[6] !== undefined) parent.children.push(decode(m[6]));
    else if (m[1] !== undefined) parent.children.push(m[1]);
    else if (m[3] !== undefined) {
      if (m[2]) {
        if (stack.length > 1) stack.pop();
        continue;
      }
      const el: El = { name: m[3], attrs: {}, children: [] };
      let a: RegExpExecArray | null;
      attribute.lastIndex = 0;
      while ((a = attribute.exec(m[4]))) el.attrs[a[1]] = decode(a[2] ?? a[3] ?? "");
      parent.children.push(el);
      if (!m[5]) stack.push(el);
    }
  }
  return root;
}

const kids = (el: El | undefined, name?: string): El[] =>
  (el?.children ?? []).filter((c): c is El => typeof c !== "string" && (!name || c.name === name));
const kid = (el: El | undefined, name: string) => kids(el, name)[0];
const val = (el: El | undefined, name: string) => kid(el, name)?.attrs["w:val"];

// ---------- styles and numbering ----------

type NumRef = { numId: string; level: number };
type Style = { name: string; basedOn?: string; outline?: number; num?: Partial<NumRef>; bold?: boolean };
type Level = { format: string; text: string; start: number };
type Numbering = { abstractOf: Map<string, string>; levels: Map<string, Level[]>; starts: Map<string, Map<number, number>> };

function readStyles(xml: string | undefined): Map<string, Style> {
  const out = new Map<string, Style>();
  if (!xml) return out;
  for (const s of kids(kid(parseXml(xml), "w:styles"), "w:style")) {
    const pPr = kid(s, "w:pPr");
    const numPr = kid(pPr, "w:numPr");
    const outline = val(pPr, "w:outlineLvl");
    const numId = val(numPr, "w:numId");
    const ilvl = val(numPr, "w:ilvl");
    out.set(s.attrs["w:styleId"], {
      name: (val(s, "w:name") ?? "").toLowerCase(),
      basedOn: val(s, "w:basedOn"),
      outline: outline === undefined ? undefined : Number(outline),
      num: numPr ? { numId, level: ilvl === undefined ? undefined : Number(ilvl) } : undefined,
    });
  }
  return out;
}

/** A style with what it takes from the ones it is based on. */
function styleOf(styles: Map<string, Style>, id: string | undefined): Style | null {
  let style = id ? styles.get(id) : undefined;
  if (!style) return null;
  const merged: Style = { ...style };
  for (let i = 0; i < 8 && style?.basedOn; i++) {
    style = styles.get(style.basedOn);
    if (!style) break;
    merged.outline ??= style.outline;
    if (style.num) merged.num = { numId: merged.num?.numId ?? style.num.numId, level: merged.num?.level ?? style.num.level };
  }
  return merged;
}

function readNumbering(xml: string | undefined): Numbering {
  const out: Numbering = { abstractOf: new Map(), levels: new Map(), starts: new Map() };
  if (!xml) return out;
  const root = kid(parseXml(xml), "w:numbering");
  for (const a of kids(root, "w:abstractNum")) {
    const levels: Level[] = [];
    for (const l of kids(a, "w:lvl")) {
      levels[Number(l.attrs["w:ilvl"] ?? 0)] = {
        format: val(l, "w:numFmt") ?? "decimal",
        text: val(l, "w:lvlText") ?? "",
        start: Number(val(l, "w:start") ?? 1),
      };
    }
    out.levels.set(a.attrs["w:abstractNumId"], levels);
  }
  for (const n of kids(root, "w:num")) {
    const id = n.attrs["w:numId"];
    out.abstractOf.set(id, val(n, "w:abstractNumId") ?? "");
    for (const o of kids(n, "w:lvlOverride")) {
      const start = val(o, "w:startOverride");
      if (start === undefined) continue;
      if (!out.starts.has(id)) out.starts.set(id, new Map());
      out.starts.get(id)!.set(Number(o.attrs["w:ilvl"] ?? 0), Number(start));
    }
  }
  return out;
}

const ROMAN: [number, string][] = [[1000, "m"], [900, "cm"], [500, "d"], [400, "cd"], [100, "c"], [90, "xc"], [50, "l"], [40, "xl"], [10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"]];
function written(value: number, format: string): string {
  if (format === "lowerLetter" || format === "upperLetter") {
    const letter = String.fromCharCode(97 + ((value - 1) % 26)).repeat(Math.floor((value - 1) / 26) + 1);
    return format === "upperLetter" ? letter.toUpperCase() : letter;
  }
  if (format === "lowerRoman" || format === "upperRoman") {
    let n = value;
    let s = "";
    for (const [v, r] of ROMAN) {
      while (n >= v) {
        s += r;
        n -= v;
      }
    }
    return format === "upperRoman" ? s.toUpperCase() : s;
  }
  return String(value);
}

/** Keeps the counters of the lists of the document, in order, as Word does. */
function counter(numbering: Numbering) {
  const counts = new Map<string, (number | undefined)[]>();
  const restarted = new Set<string>();
  return (ref: NumRef): ListInfo | null => {
    const abstract = numbering.abstractOf.get(ref.numId);
    const levels = abstract === undefined ? undefined : numbering.levels.get(abstract);
    const level = levels?.[ref.level];
    if (!levels || !level || level.format === "none") return null;
    if (level.format === "bullet") return { level: ref.level, format: "bullet", value: 0, label: "" };

    const own = counts.get(abstract!) ?? [];
    counts.set(abstract!, own);
    const override = numbering.starts.get(ref.numId)?.get(ref.level);
    const key = `${ref.numId}:${ref.level}`;
    if (override !== undefined && !restarted.has(key)) {
      restarted.add(key);
      own[ref.level] = override;
    } else {
      own[ref.level] = own[ref.level] === undefined ? level.start : own[ref.level]! + 1;
    }
    own.length = ref.level + 1;

    const label = level.text.replace(/%(\d)/g, (_, d: string) => {
      const i = Number(d) - 1;
      return written(own[i] ?? levels[i]?.start ?? 1, levels[i]?.format ?? "decimal");
    });
    const format = level.format.endsWith("Letter") ? "letter" : level.format.endsWith("Roman") ? "roman" : "number";
    return { level: ref.level, format, value: own[ref.level]!, label: label.trim() };
  };
}

// ---------- the document ----------

const on = (rPr: El | undefined, name: string) => {
  const el = kid(rPr, name);
  return !!el && !["0", "false", "none"].includes(el.attrs["w:val"] ?? "");
};

export async function readWordFile(bytes: Uint8Array): Promise<WordFile> {
  const files = await unzip(bytes, ["word/document.xml", "word/styles.xml", "word/numbering.xml", "word/_rels/document.xml.rels"]);
  const main = files.get("word/document.xml");
  if (!main) throw new Error("not a Word file");
  const styles = readStyles(files.get("word/styles.xml"));
  const count = counter(readNumbering(files.get("word/numbering.xml")));
  const links = new Map<string, string>();
  const rels = files.get("word/_rels/document.xml.rels");
  if (rels) {
    for (const r of kids(kid(parseXml(rels), "Relationships"), "Relationship")) {
      if (r.attrs.TargetMode === "External") links.set(r.attrs.Id, r.attrs.Target);
    }
  }
  const result: WordFile = { blocks: [], pictures: 0, textBoxes: 0 };

  /** The words of a paragraph; what is deleted with track changes is left out. */
  function runsOf(el: El, href: string | undefined, out: Run[]) {
    for (const c of kids(el)) {
      if (c.name === "w:r") {
        const rPr = kid(c, "w:rPr");
        const format: Omit<Run, "text"> = {};
        if (on(rPr, "w:b")) format.bold = true;
        if (on(rPr, "w:i")) format.italic = true;
        if (on(rPr, "w:u")) format.underline = true;
        if (href) format.href = href;
        let text = "";
        for (const t of kids(c)) {
          if (t.name === "w:t") text += t.children.filter((x): x is string => typeof x === "string").join("");
          else if (t.name === "w:tab") text += " ";
          else if (t.name === "w:br" || t.name === "w:cr") text += t.attrs["w:type"] === "page" ? "" : "\n";
          else if (t.name === "w:noBreakHyphen") text += "-";
          else if (t.name === "w:drawing" || t.name === "w:pict" || t.name === "mc:AlternateContent") {
            const inside = JSON.stringify(t);
            if (inside.includes("w:txbxContent")) result.textBoxes++;
            else result.pictures++;
          }
        }
        if (text) out.push({ text, ...format });
      } else if (c.name === "w:hyperlink") {
        runsOf(c, links.get(c.attrs["r:id"]), out);
      } else if (c.name === "w:ins" || c.name === "w:smartTag" || c.name === "w:fldSimple" || c.name === "w:moveTo") {
        runsOf(c, href, out);
      } else if (c.name === "w:sdt") {
        const content = kid(c, "w:sdtContent");
        if (content) runsOf(content, href, out);
      }
    }
  }

  function paragraphOf(p: El): Paragraph | null {
    const pPr = kid(p, "w:pPr");
    const style = styleOf(styles, val(pPr, "w:pStyle"));
    // The table of contents is not part of the manual: it is made again by the app.
    if (style?.name.startsWith("toc")) return null;
    const named = style?.name.match(/^heading ([1-6])$/);
    const outline = val(pPr, "w:outlineLvl");
    const level = outline !== undefined ? Number(outline) : style?.outline;
    const heading = named ? Number(named[1]) : level !== undefined && level >= 0 && level < 6 ? level + 1 : null;

    const numPr = kid(pPr, "w:numPr");
    const numId = val(numPr, "w:numId") ?? style?.num?.numId;
    const ilvl = val(numPr, "w:ilvl");
    const list =
      numId && numId !== "0" ? count({ numId, level: ilvl !== undefined ? Number(ilvl) : (style?.num?.level ?? 0) }) : null;

    const runs: Run[] = [];
    runsOf(p, undefined, runs);
    return { type: "p", heading, list, runs };
  }

  function tableOf(tbl: El): TableBlock {
    const rows: Cell[][] = [];
    // Column -> the cell that goes on downwards (vertical merge).
    const open = new Map<number, Cell>();
    for (const tr of kids(tbl, "w:tr")) {
      const row: Cell[] = [];
      let column = 0;
      for (const tc of kids(tr, "w:tc")) {
        const tcPr = kid(tc, "w:tcPr");
        const colspan = Number(val(tcPr, "w:gridSpan") ?? 1) || 1;
        const merge = kid(tcPr, "w:vMerge");
        if (merge && merge.attrs["w:val"] !== "restart" && open.has(column)) {
          open.get(column)!.rowspan++;
        } else {
          const paragraphs: Paragraph[] = [];
          const walk = (el: El) => {
            for (const c of kids(el)) {
              if (c.name === "w:p") {
                const p = paragraphOf(c);
                if (p && textOf(p)) paragraphs.push(p);
              } else if (c.name === "w:tbl" || c.name === "w:tr" || c.name === "w:tc" || c.name === "w:sdt" || c.name === "w:sdtContent") {
                // A table inside a cell: its words stay in the cell.
                walk(c);
              }
            }
          };
          walk(tc);
          const cell: Cell = { colspan, rowspan: 1, paragraphs };
          row.push(cell);
          if (merge) open.set(column, cell);
          else open.delete(column);
        }
        column += colspan;
      }
      if (row.length) rows.push(row);
    }
    return { type: "table", rows };
  }

  function walkBody(el: El) {
    for (const c of kids(el)) {
      if (c.name === "w:p") {
        const p = paragraphOf(c);
        if (p) result.blocks.push(p);
      } else if (c.name === "w:tbl") {
        result.blocks.push(tableOf(c));
      } else if (c.name === "w:sdt" || c.name === "w:sdtContent" || c.name === "w:customXml" || c.name === "w:ins") {
        walkBody(c);
      }
    }
  }
  const body = kid(kid(parseXml(main), "w:document"), "w:body");
  if (!body) throw new Error("not a Word file");
  walkBody(body);
  return result;
}
