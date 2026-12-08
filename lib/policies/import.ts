// From the Word of a service to its policies (docs/base-policies.md, "Carga inicial"). Pure and without AI. The structure
// comes from the Word itself (Irene, 08/12/2026: "que tomaras tú la estructura una vez te suben el Word"): a title that
// repeats from policy to policy is a section, and the heading style above it says where each policy starts. Who loads
// ticks and renames what was found, and then the file is split with it. Nothing is lost in silence: a title that is not
// a section stays as a subheading where it was, and text outside any policy or opening page is listed.

import type { RichDoc, RichNode } from "@/lib/rich-text/doc";
import { type Block, type ListInfo, type Paragraph, type Run, textOf, type WordFile } from "@/lib/policies/docx";
import { isDate, NUMBER_MAX, SECTION_MAX, TITLE_MAX, USUAL_SECTIONS, type Part, type Section } from "@/lib/policies/types";

export type FoundPolicy = {
  key: string;
  number: string;
  title: string;
  effective: string | null;
  review: string | null;
  /** What the Word says under "Amendments". */
  amendments: string;
  parts: Part[];
};

export type ImportResult = {
  policies: FoundPolicy[];
  openings: { title: string; doc: RichDoc }[];
  /** Words that are not part of any policy or opening page: chapter titles, covers. */
  ignored: string[];
};

/** A title that is not a section but whose text goes inside one: key of the title -> id of the section. */
export type Choices = Record<string, string>;

/** A title found inside the policies, that may be a section of the skeleton. */
export type FoundSection = {
  key: string;
  title: string;
  /** In how many policies it is. */
  count: number;
  /** Proposed as a section. */
  suggested: boolean;
};

export type Structure = {
  policyLevel: number;
  /** The Word names each policy ("POLICY 1.0"): that says where they start, and the heading level is not asked. */
  labelled: boolean;
  /** The heading levels of the file, with an example each: to say which one is a policy. */
  levels: { level: number; count: number; example: string }[];
  /** How many policies the sections were counted in. */
  policies: number;
  sections: FoundSection[];
  openings: string[];
};

const normal = (s: string) =>
  s
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/^[\d.\s]+/, "")
    .replace(/[:.\s]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();

// Other ways the manuals name the usual sections.
const ALIASES: Record<string, string[]> = {
  "required by": ["requirement", "requirements", "legislative requirements", "regulatory requirements"],
  purpose: ["aim", "aims", "rationale", "objective", "objectives"],
  policy: ["policy statement", "statement"],
  procedures: ["procedure", "implementation"],
  "related policies and procedures": ["related policies", "related policy", "links to other policies"],
  "supporting documents": ["sources", "references", "further reading", "resources"],
};

const NUMBERED = /^(\d{1,3}(?:\.\d{1,3}){0,3})[.)]?\s+(\S.*)$/;

/** "1.2 Sleep and rest" -> number and title; Word's automatic number counts too. */
function heading(p: Paragraph): { number: string; title: string } {
  const text = textOf(p);
  const typed = text.match(NUMBERED);
  if (typed) return { number: typed[1], title: typed[2] };
  const label = p.list?.label.replace(/[.)]+$/, "") ?? "";
  return { number: /\d/.test(label) ? label : "", title: text };
}

// ---------- dates ----------

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];

function dateIn(text: string): string | null {
  const pad = (n: number) => String(n).padStart(2, "0");
  const slash = text.match(/\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})\b/);
  if (slash) {
    const year = slash[3].length === 2 ? 2000 + Number(slash[3]) : Number(slash[3]);
    const date = `${year}-${pad(Number(slash[2]))}-${pad(Number(slash[1]))}`;
    return isDate(date) ? date : null;
  }
  const words = text.toLowerCase().match(new RegExp(`\\b(?:(\\d{1,2})(?:st|nd|rd|th)?\\s+)?(${MONTHS.join("|")}|${MONTHS.map((m) => m.slice(0, 3)).join("|")})\\.?\\s+(\\d{4})\\b`));
  if (words) {
    const month = MONTHS.findIndex((m) => m.startsWith(words[2])) + 1;
    const date = `${words[3]}-${pad(month)}-${pad(Number(words[1] ?? 1))}`;
    return isDate(date) ? date : null;
  }
  return null;
}

const EFFECTIVE = /\b(effective|approved|approval|implementation|implemented|adopted|issued?)(?:\s+(date|on|from))?\s*[:\-–]?\s*/i;
const REVIEW = /\b(next review|review date|review due|to be reviewed|review)(?:\s+(date|on|by|due))?\s*[:\-–]?\s*/i;

/** Dates written in a short line ("Effective: 12/03/2026 | Review: 12/03/2027"). */
function datesIn(text: string): { effective: string | null; review: string | null } | null {
  if (text.length > 160) return null;
  const effective = EFFECTIVE.exec(text);
  const review = REVIEW.exec(text);
  const after = (m: RegExpExecArray | null) => (m ? dateIn(text.slice(m.index + m[0].length, m.index + m[0].length + 30)) : null);
  const found = { effective: after(effective), review: after(review) };
  return found.effective || found.review ? found : null;
}

type Table = Extract<Block, { type: "table" }>;

const cellText = (c: Table["rows"][number][number]) => c.paragraphs.map(textOf).join(" ").trim();

/** The table without some of its rows (a cell that was merged over them gets shorter). */
function withoutRows(block: Table, out: (row: Table["rows"][number], i: number) => boolean): Table {
  const rows = block.rows.map((r) => r.map((c) => ({ ...c })));
  for (let i = rows.length - 1; i >= 0; i--) {
    if (!out(block.rows[i], i)) continue;
    for (let k = 0; k < i; k++) for (const c of rows[k]) if (k + c.rowspan > i) c.rowspan--;
    rows.splice(i, 1);
  }
  return { ...block, rows };
}

/**
 * The table that closes a policy ("Effective Date | April 2026", "Review due | April 2027", "Amendments"). It never
 * goes into the text (Irene, 08/12/2026: "esa tabla es para poner las fechas, y ya las ponemos en lo de abajo"): its
 * dates and amendments become those of the version. `rest` is anything else it says, so nothing is lost.
 */
function tableDates(block: Table) {
  const rows = block.rows.map((r) => r.map(cellText));
  const found = { effective: null as string | null, review: null as string | null };
  const used = new Set<number>();
  const labels = new Set<string>();
  rows.forEach((row, i) =>
    row.forEach((cell, j) => {
      // A label, not a sentence that happens to say "review".
      if (cell.length > 60) return;
      for (const [key, pattern] of [["effective", EFFECTIVE], ["review", REVIEW]] as const) {
        if (found[key] || !pattern.test(cell)) continue;
        labels.add(key);
        used.add(i);
        const beside = dateIn(cell) ?? dateIn(row[j + 1] ?? "");
        const below = beside ? null : dateIn(rows[i + 1]?.[j] ?? "");
        found[key] = beside ?? below;
        if (below) used.add(i + 1);
      }
    }),
  );
  // A date next to a label, or the two labels even with the dates still to be written.
  if (!found.effective && !found.review && labels.size < 2) return null;
  // "Amendments" and everything written under it.
  const from = rows.findIndex((r) => /^amendments?\b/i.test(r[0] ?? ""));
  let amendments = "";
  if (from >= 0) {
    for (let i = from; i < rows.length; i++) used.add(i);
    amendments = rows
      .slice(from)
      .map((r) => r.filter(Boolean).join(" "))
      .join("\n")
      .replace(/^amendments?\s*:?\s*/i, "")
      .trim();
  }
  const rest = withoutRows(block, (_, i) => used.has(i));
  return { ...found, amendments, rest: rest.rows.length ? rest : null };
}

// ---------- text ----------

function inline(runs: Run[]): RichNode[] {
  const out: RichNode[] = [];
  for (const r of runs) {
    const marks: NonNullable<Extract<RichNode, { type: "text" }>["marks"]> = [];
    if (r.bold) marks.push({ type: "bold" });
    if (r.italic) marks.push({ type: "italic" });
    if (r.underline && !r.href) marks.push({ type: "underline" });
    if (r.href) marks.push({ type: "link", attrs: { href: r.href } });
    r.text.split("\n").forEach((piece, i) => {
      if (i > 0) out.push({ type: "hardBreak" });
      if (piece) out.push(marks.length ? { type: "text", text: piece, marks } : { type: "text", text: piece });
    });
  }
  return out;
}

/** Takes the first `length` characters away (a number typed by hand). */
function without(runs: Run[], length: number): Run[] {
  const out: Run[] = [];
  let left = length;
  for (const r of runs) {
    if (left >= r.text.length) {
      left -= r.text.length;
      continue;
    }
    out.push(left ? { ...r, text: r.text.slice(left) } : r);
    left = 0;
  }
  return out;
}

type Item = { list: ListInfo; runs: Run[] };

/** A list written by hand: "1.0 Text", "1.1 Text", "a) Text", "• Text". */
function typedItem(p: Paragraph): Item | null {
  const raw = p.runs.map((r) => r.text).join("");
  const make = (match: RegExpMatchArray, list: Omit<ListInfo, "label">): Item => ({
    list: { ...list, label: "" },
    runs: without(p.runs, match[0].length),
  });
  let m = raw.match(/^\s*(\d{1,2})\.0\.?\s+/);
  if (m) return make(m, { level: 0, format: "number", value: Number(m[1]) });
  m = raw.match(/^\s*\d{1,2}\.(\d{1,2})\.?\s+/);
  if (m) return make(m, { level: 1, format: "number", value: Number(m[1]) });
  m = raw.match(/^\s*\(?([a-h])\)\s+/);
  if (m) return make(m, { level: 2, format: "letter", value: m[1].charCodeAt(0) - 96 });
  m = raw.match(/^\s*[•▪●◦]\s*/);
  if (m) return make(m, { level: 0, format: "bullet", value: 0 });
  return null;
}

type ListNode = Extract<RichNode, { type: "bulletList" | "orderedList" }>;

/** Turns the pieces of a section into a text with format, nesting the lists. */
function writer() {
  const content: RichNode[] = [];
  let stack: { level: number; list: ListNode; shape: string }[] = [];
  const close = () => {
    stack = [];
  };
  return {
    content,
    item({ list, runs }: Item) {
      const words = inline(runs);
      if (!words.length) return;
      const shape = list.format === "bullet" ? "bullet" : list.format === "number" ? "number" : list.format;
      while (stack.length && stack[stack.length - 1].level > list.level) stack.pop();
      let top = stack[stack.length - 1];
      if (top && top.level === list.level && top.shape !== shape) {
        stack.pop();
        top = stack[stack.length - 1];
      }
      if (!top || top.level < list.level) {
        const type = list.format === "letter" ? ("a" as const) : list.format === "roman" ? ("i" as const) : undefined;
        const attrs = { ...(list.value > 1 ? { start: list.value } : {}), ...(type ? { type } : {}) };
        const node: ListNode =
          list.format === "bullet"
            ? { type: "bulletList", content: [] }
            : { type: "orderedList", ...(Object.keys(attrs).length ? { attrs } : {}), content: [] };
        const into = top ? (top.list.content[top.list.content.length - 1] as Extract<RichNode, { type: "listItem" }>).content : content;
        into.push(node);
        top = { level: list.level, list: node, shape };
        stack.push(top);
      }
      top.list.content.push({ type: "listItem", content: [{ type: "paragraph", content: words }] });
    },
    block(node: RichNode) {
      close();
      content.push(node);
    },
    paragraph(p: Paragraph) {
      if (!textOf(p)) return;
      if (p.list) return this.item({ list: p.list, runs: p.runs });
      const typed = typedItem(p);
      if (typed) return this.item(typed);
      this.block({ type: "paragraph", content: inline(p.runs) });
    },
    table(block: Extract<Block, { type: "table" }>) {
      const allBold = (paragraphs: Paragraph[]) => paragraphs.length > 0 && paragraphs.every((p) => p.runs.every((r) => !r.text.trim() || r.bold));
      const header = block.rows.length > 1 && block.rows[0].every((c) => allBold(c.paragraphs));
      this.block({
        type: "table",
        content: block.rows.map((row, i) => ({
          type: "tableRow" as const,
          content: row.map((cell) => {
            const inside = writer();
            cell.paragraphs.forEach((p) => inside.paragraph(p));
            const attrs = {
              ...(cell.colspan > 1 ? { colspan: cell.colspan } : {}),
              ...(cell.rowspan > 1 ? { rowspan: cell.rowspan } : {}),
            };
            return {
              type: header && i === 0 ? ("tableHeader" as const) : ("tableCell" as const),
              ...(Object.keys(attrs).length ? { attrs } : {}),
              content: inside.content.length ? inside.content : [{ type: "paragraph" as const }],
            };
          }),
        })),
      });
    },
    doc: (): RichDoc => ({ type: "doc", content }),
  };
}

type Writer = ReturnType<typeof writer>;

// ---------- the whole file ----------

export function levelsOf(file: WordFile): Structure["levels"] {
  const levels = new Map<number, { count: number; example: string }>();
  for (const b of file.blocks) {
    if (b.type !== "p" || !b.heading || !textOf(b)) continue;
    const found = levels.get(b.heading);
    if (found) found.count++;
    else levels.set(b.heading, { count: 1, example: textOf(b).slice(0, 80) });
  }
  return [...levels].sort((a, b) => a[0] - b[0]).map(([level, v]) => ({ level, ...v }));
}

function sectionFinder(sections: Pick<Section, "id" | "title">[]) {
  const names = new Map<string, string>();
  for (const s of sections) names.set(normal(s.title), s.id);
  for (const s of sections) {
    for (const [usual, others] of Object.entries(ALIASES)) {
      if (normal(s.title) !== usual) continue;
      for (const other of others) if (!names.has(other)) names.set(other, s.id);
    }
  }
  return (p: Paragraph): string | null => {
    const text = textOf(p);
    if (!text || text.length > 80) return null;
    const id = names.get(normal(text));
    if (!id) return null;
    // A plain line only counts when it looks like a title: all bold, or ending with a colon, or just the name.
    return p.heading || !p.list ? id : null;
  };
}

// ---------- policies named by their number ----------

// Koolanga writes "POLICY 1.0" in one heading and the title in the next one (Irene, 08/12/2026): they are one policy.
const LABEL = /^policy\s*(?:no\.?|number)?\s*[:#]?\s*(\d{1,3}(?:\.\d{1,3}){0,3})\.?(?:\s*[-–—:|]\s*|\s+|$)(.*)$/i;

/** The file with each label and its title joined, and which headings start a policy (none: the Word has no labels). */
function labelled(file: WordFile): { blocks: Block[]; starts: Set<Block> } {
  const blocks: Block[] = [];
  const starts = new Set<Block>();
  for (let i = 0; i < file.blocks.length; i++) {
    const b = file.blocks[i];
    const m = b.type === "p" && b.heading ? textOf(b).match(LABEL) : null;
    if (b.type !== "p" || !m) {
      blocks.push(b);
      continue;
    }
    let title = m[2].trim();
    if (!title) {
      let j = i + 1;
      let next = file.blocks[j];
      while (next?.type === "p" && !textOf(next)) next = file.blocks[++j];
      const words = next?.type === "p" ? textOf(next) : "";
      if (words && words.length <= TITLE_MAX && !LABEL.test(words) && !datesIn(words)) {
        title = words;
        i = j;
      }
    }
    const joined: Paragraph = { type: "p", heading: b.heading, list: null, runs: [{ text: `${m[1]} ${title || textOf(b)}` }] };
    blocks.push(joined);
    starts.add(joined);
  }
  // One alone is not a way of writing the manual.
  return starts.size > 1 ? { blocks, starts } : { blocks: file.blocks, starts: new Set() };
}

// ---------- the structure ----------

const allBold = (p: Paragraph) => p.runs.every((r) => !r.text.trim() || r.bold);

/** Could this line be the title of a section? A heading, or a short line all in bold outside the lists. */
function titleKey(p: Paragraph): string | null {
  const text = textOf(p);
  if (!text || text.length > SECTION_MAX || datesIn(text)) return null;
  if (!p.heading && (p.list || !allBold(p) || /[.;,]$/.test(text))) return null;
  return normal(text) || null;
}

const USUAL = new Set([...USUAL_SECTIONS.map(normal), ...Object.keys(ALIASES), ...Object.values(ALIASES).flat()]);

/** "2. PURPOSE:" -> "Purpose". */
function clean(text: string): string {
  const words = text.replace(/^[\d.\s]+/, "").replace(/[:.\s]+$/, "");
  return words === words.toUpperCase() ? words.charAt(0) + words.slice(1).toLowerCase() : words;
}

type Found = { start: number; keys: Map<string, string> };

/** The policies if they started at this heading level, with the titles that repeat inside each. */
function split(file: WordFile, level: number, repeats: (key: string) => boolean, starts: Set<Block>): Found[] {
  const policies: Found[] = [];
  let policy: Found | null = null;
  file.blocks.forEach((b, i) => {
    if (b.type !== "p" || !textOf(b)) return;
    const key = titleKey(b);
    if (starts.size) {
      if (starts.has(b)) {
        policies.push((policy = { start: i, keys: new Map() }));
        return;
      }
      // A chapter title is not a section.
      if (b.heading && b.heading <= level && !(key && repeats(key))) return;
    } else if (b.heading && b.heading <= level && !(key && repeats(key))) {
      // A title that repeats is never a policy, even at the same level.
      policy = null;
      if (b.heading === level) policies.push((policy = { start: i, keys: new Map() }));
      return;
    }
    if (policy && key && !policy.keys.has(key)) policy.keys.set(key, textOf(b));
  });
  return policies;
}

/** The opening pages: the titles with text that come before the first policy. */
function openingsBefore(file: WordFile, end: number, level: number): string[] {
  const pages: { title: string; level: number; text: boolean }[] = [];
  for (const b of file.blocks.slice(0, end)) {
    const page = pages[pages.length - 1];
    if (b.type === "p" && b.heading && textOf(b) && b.heading <= level && (!page || b.heading <= page.level)) {
      pages.push({ title: clean(textOf(b)).slice(0, SECTION_MAX), level: b.heading, text: false });
    } else if (page && (b.type === "table" || (textOf(b) && !b.heading))) {
      page.text = true;
    }
  }
  return [...new Set(pages.filter((p) => p.text).map((p) => p.title))];
}

/** What the Word is made of. `level` forces the heading level of the policies. */
export function findStructure(word: WordFile, level?: number): Structure {
  const { blocks, starts } = labelled(word);
  const file = { ...word, blocks };
  const labelLevel = blocks.find((b) => starts.has(b));
  const times = new Map<string, number>();
  for (const b of file.blocks) {
    const key = b.type === "p" ? titleKey(b) : null;
    if (key) times.set(key, (times.get(key) ?? 0) + 1);
  }
  const repeats = (key: string) => (times.get(key) ?? 0) > 1 || USUAL.has(key);
  const levels = levelsOf(file);
  const withSections = (list: Found[]) => list.filter((p) => [...p.keys.keys()].some(repeats)).length;
  // The level with most headings that have sections inside; on a tie the deeper one (chapters hold policies).
  const best = levels
    .map((l) => ({ level: l.level, score: withSections(split(file, l.level, repeats, starts)) }))
    .sort((a, b) => b.score - a.score || b.level - a.level)[0];
  const policyLevel =
    labelLevel?.type === "p" && labelLevel.heading
      ? labelLevel.heading
      : (level ?? (best?.score ? best.level : (levels[levels.length - 1]?.level ?? 1)));

  const all = split(file, policyLevel, repeats, starts);
  // With labels the first one is the first policy; without them, the first heading that has sections.
  const first = starts.size ? 0 : all.findIndex((p) => [...p.keys.keys()].some(repeats));
  const policies = first < 0 ? all : all.slice(first);

  const found = new Map<string, { count: number; position: number; spellings: Map<string, number>; heading: boolean }>();
  for (const p of policies) {
    const keys = [...p.keys];
    // "Procedure" counts as "Procedures" when the file has both.
    const usualOf = (key: string) =>
      Object.entries(ALIASES).find(([usual, others]) => times.has(usual) && others.includes(key))?.[0] ?? key;
    keys.forEach(([key, text], i) => {
      const name = usualOf(key);
      let f = found.get(name);
      if (!f) found.set(name, (f = { count: 0, position: 0, spellings: new Map(), heading: false }));
      f.count++;
      f.position += i / keys.length;
      if (name === key) f.spellings.set(clean(text), (f.spellings.get(clean(text)) ?? 0) + 1);
      f.heading ||= !/^\d/.test(text);
    });
  }

  const often = Math.max(2, Math.ceil(policies.length * 0.3));
  const sections = [...found]
    .map(([key, f]) => ({
      key,
      title: [...f.spellings].sort((a, b) => b[1] - a[1])[0]?.[0] ?? clean(key),
      count: f.count,
      suggested: USUAL.has(key) || f.count >= often || policies.length === 1,
      position: f.position / f.count,
      listed: f.heading,
    }))
    .filter((x) => x.suggested || x.count > 1 || x.listed)
    .sort((a, b) =>
      a.suggested !== b.suggested ? (a.suggested ? -1 : 1) : a.suggested ? a.position - b.position : b.count - a.count,
    )
    .slice(0, 60)
    .map(({ key, title, count, suggested }) => ({ key, title, count, suggested }));

  return {
    policyLevel,
    labelled: starts.size > 0,
    levels,
    policies: policies.length,
    sections,
    openings: openingsBefore(file, policies[0]?.start ?? file.blocks.length, policyLevel),
  };
}

/**
 * Splits the file with the structure chosen: `sections` of every policy, `openingTitles`, `choices` for the titles that
 * go inside another section, and the heading level of the policies.
 */
export function importManual(
  word: WordFile,
  sections: Pick<Section, "id" | "title">[],
  openingTitles: string[],
  choices: Choices,
  policyLevel: number,
): ImportResult {
  const { blocks, starts } = labelled(word);
  const find = sectionFinder(sections);
  const openingNames = new Map(openingTitles.map((t) => [normal(t), t]));
  const titleOf = new Map(sections.map((s) => [s.id, s.title]));
  const fallback = sections.find((s) => normal(s.title) === "policy")?.id ?? sections[0]?.id ?? "";

  const openings: { title: string; level: number; writer: Writer }[] = [];
  const policies: {
    number: string;
    title: string;
    effective: string | null;
    review: string | null;
    amendments: string;
    writers: Map<string, Writer>;
  }[] = [];
  const ignored: string[] = [];

  let opening: (typeof openings)[number] | null = null;
  let policy: (typeof policies)[number] | null = null;
  let section = fallback;

  const into = (): Writer | null => {
    if (opening) return opening.writer;
    if (!policy) return null;
    let w = policy.writers.get(section);
    if (!w) policy.writers.set(section, (w = writer()));
    return w;
  };
  const ignore = (text: string) => {
    if (text && ignored.length < 200) ignored.push(text.slice(0, 120));
  };

  for (const [i, block] of blocks.entries()) {
    if (block.type === "table") {
      // Rows with nothing written are space in the design of the Word, not lines of the policy (Irene, 08/12/2026).
      let table = withoutRows(block, (row) => !row.some(cellText));
      if (!table.rows.length) continue;
      const dates = policy ? tableDates(table) : null;
      if (dates && policy) {
        policy.effective ??= dates.effective;
        policy.review ??= dates.review;
        policy.amendments = [policy.amendments, dates.amendments].filter(Boolean).join("\n");
        if (!dates.rest) continue;
        table = dates.rest;
      }
      const w = into();
      if (w) w.table(table);
      else ignore("A table");
      continue;
    }
    const text = textOf(block);
    if (!text) continue;
    const level = block.heading;

    // An opening page: only before the first policy.
    if (!policies.length && openingNames.has(normal(text)) && (level || block.runs.every((r) => !r.text.trim() || r.bold))) {
      opening = { title: openingNames.get(normal(text))!, level: level ?? 6, writer: writer() };
      openings.push(opening);
      continue;
    }

    const known = find(block);

    // Another title as high as the policies: part of the opening page it is in, a chapter, or a new policy.
    if (starts.has(block) || (level && level <= policyLevel && !known)) {
      if (!starts.has(block)) {
        if (opening && level! > opening.level) {
          opening.writer.block({ type: "heading", attrs: { level: 3 }, content: inline(block.runs) });
          continue;
        }
        const next = blocks.slice(i + 1).find((b) => b.type === "table" || textOf(b));
        // With labels only they start a policy: a title with text under it stays inside the one being read.
        if (starts.size && policy && level === policyLevel && next && !starts.has(next)) {
          into()!.block({ type: "heading", attrs: { level: 3 }, content: inline(block.runs) });
          continue;
        }
        // A chapter: it closes the policy before it.
        if (starts.size || level! < policyLevel) {
          opening = null;
          policy = null;
          ignore(text);
          continue;
        }
      }
      opening = null;
      const h = heading(block);
      policy = {
        number: h.number.slice(0, NUMBER_MAX),
        title: h.title.slice(0, TITLE_MAX),
        effective: null,
        review: null,
        amendments: "",
        writers: new Map(),
      };
      policies.push(policy);
      section = fallback;
      continue;
    }

    if (policy && known) {
      section = known;
      continue;
    }

    // A title sent inside a section: what follows goes there, and its own name stays as a subheading.
    const key = policy ? titleKey(block) : null;
    const choice = key ? choices[key] : undefined;
    if (choice && titleOf.has(choice)) {
      section = choice;
      into()!.block({ type: "heading", attrs: { level: 3 }, content: inline(block.runs) });
      continue;
    }

    if (policy) {
      const dates = datesIn(text);
      if (dates) {
        policy.effective ??= dates.effective;
        policy.review ??= dates.review;
        continue;
      }
    }

    if (level && policy) {
      const h = heading(block);
      // "2.1 Something" written as a heading is a clause of the list, so what hangs from it keeps its number.
      if (h.number && /^\d+\.\d+$/.test(h.number)) {
        const [first, second] = h.number.split(".").map(Number);
        const typed = textOf(block).match(NUMBERED);
        const raw = block.runs.map((r) => r.text).join("");
        const runs = typed ? without(block.runs, raw.indexOf(typed[2])) : block.runs;
        into()!.item({
          list: { level: second ? 1 : 0, format: "number", value: second || first, label: "" },
          runs: runs.map((r) => ({ ...r, bold: true })),
        });
        continue;
      }
      into()!.block({ type: "heading", attrs: { level: 3 }, content: inline(block.runs) });
      continue;
    }

    const w = into();
    if (!w) {
      ignore(text);
      continue;
    }
    if (level) w.block({ type: "heading", attrs: { level: 3 }, content: inline(block.runs) });
    else w.paragraph(block);
  }

  return {
    policies: policies.map((p, i) => ({
      key: `${i}`,
      number: p.number,
      title: p.title,
      effective: p.effective,
      review: p.review,
      amendments: p.amendments,
      parts: sections.flatMap((s) => {
        const w = p.writers.get(s.id);
        return w && w.content.length ? [{ s: s.id, t: s.title, d: w.doc() }] : [];
      }),
    })),
    openings: openings.filter((o) => o.writer.content.length).map((o) => ({ title: o.title, doc: o.writer.doc() })),
    ignored,
  };
}
