// Where an AI suggestion goes inside the text of a policy (docs/base-policies.md, "Revisión con IA"). Each line of the
// policy is a "block" with an id the AI points at; the app, not the AI, puts the new text in its place. Pure.

import type { RichDoc } from "@/lib/rich-text/doc";

export type Block = {
  /** "B3": what the AI points at. */
  id: string;
  /** Which section of the policy. */
  part: number;
  path: number[];
  text: string;
  /** "1.2", "a)", "•" or "". */
  clause: string;
};

export type ChangeAction = "replace" | "add_after" | "add_end" | "remove";

type AnyNode = { type: string; text?: string; attrs?: Record<string, unknown> | null; content?: AnyNode[] };

const childrenOf = (n: AnyNode) => n.content ?? [];
export const textIn = (n: unknown): string => {
  const node = n as AnyNode;
  if (node.type === "text") return node.text ?? "";
  if (node.type === "hardBreak") return " ";
  return childrenOf(node).map(textIn).join("");
};
const same = (a: string, b: string) => a.replace(/\s+/g, " ").trim() === b.replace(/\s+/g, " ").trim();
const isList = (n: AnyNode) => n.type === "orderedList" || n.type === "bulletList";
const isLine = (n: AnyNode) => n.type === "paragraph" || n.type === "heading";

const letter = (n: number) => String.fromCharCode(96 + (((n - 1) % 26) + 1));

/** The lines of one section, numbered as on screen (.nq-clauses). */
function linesOf(doc: RichDoc): { path: number[]; text: string; clause: string }[] {
  const out: { path: number[]; text: string; clause: string }[] = [];
  const walk = (nodes: AnyNode[], path: number[], numbers: number[]) => {
    nodes.forEach((node, i) => {
      const here = [...path, i];
      if (isLine(node)) {
        const text = textIn(node).trim();
        if (text) out.push({ path: here, text, clause: "" });
      } else if (isList(node)) {
        const start = Number(node.attrs?.start ?? 1) || 1;
        childrenOf(node).forEach((item, j) => {
          const n = start + j;
          const depth = numbers.length;
          const clause =
            node.type === "bulletList" ? "•" : depth === 0 ? `${n}.0` : depth === 1 ? `${numbers[0]}.${n}` : `${letter(n)})`;
          const from = out.length;
          walk(childrenOf(item), [...here, j], node.type === "orderedList" ? [...numbers, n] : numbers);
          if (out[from]) out[from].clause ||= clause;
        });
      } else walk(childrenOf(node), here, numbers);
    });
  };
  walk(childrenOf(doc as AnyNode), [], []);
  return out;
}

/** Every line of the policy, section by section. */
export function blocksOf(docs: RichDoc[]): Block[] {
  let n = 0;
  return docs.flatMap((doc, part) => linesOf(doc).map((l) => ({ id: `B${++n}`, part, ...l })));
}

/** What is still between [square brackets]: the choices an AI suggestion leaves for the service to make. */
export const gapsIn = (docs: RichDoc[]) => blocksOf(docs).flatMap((b) => b.text.match(/\[[^\[\]]*\]/g) ?? []);

/** Is there a line that says exactly this? */
export const hasLine = (doc: RichDoc, text: string) => linesOf(doc).some((l) => same(l.text, text));

/** The AI sometimes writes the number of the line inside the text ("1.0 The educator…"): the list numbers it already. */
export const withoutNumber = (line: string) => line.replace(/^\s*(?:\d+\.\d+(?:\.\d+)*\.?|[a-z]\)|•)\s+/, "");

const paragraph = (text: string): AnyNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const item = (text: string): AnyNode => ({ type: "listItem", content: [paragraph(text)] });

/**
 * The section with the change made, or null when the line it was about is no longer there (the person changed it).
 * `anchor` is that line as it was read; `path` only chooses between two equal lines.
 */
export function applyChange(
  doc: RichDoc,
  change: { action: ChangeAction; anchor: string; path: number[]; text: string },
): RichDoc | null {
  const next = JSON.parse(JSON.stringify(doc)) as AnyNode;
  next.content ??= [];
  const lines = change.text.split("\n").map((l) => withoutNumber(l).trim()).filter(Boolean);
  if (change.action !== "remove" && !lines.length) return null;

  if (change.action === "add_end") {
    // An empty section does not keep its empty line above what is added.
    if (!linesOf(doc).length && next.content.every((n) => n.type === "paragraph")) next.content = [];
    // A new line at the end of the section, following its numbering.
    let list = next.content[next.content.length - 1];
    if (list && isList(list)) {
      const inner = childrenOf(childrenOf(list)[childrenOf(list).length - 1] ?? { type: "listItem" });
      const sub = inner[inner.length - 1];
      if (sub && isList(sub)) list = sub;
      (list.content ??= []).push(...lines.map(item));
    } else next.content.push(...lines.map(paragraph));
    return next as unknown as RichDoc;
  }

  const found = linesOf(doc).filter((l) => same(l.text, change.anchor));
  const line = found.find((l) => l.path.join() === change.path.join()) ?? found[0];
  if (!line) return null;

  const chain: AnyNode[] = [next];
  for (const i of line.path) chain.push(childrenOf(chain[chain.length - 1])[i]);
  const node = chain[chain.length - 1];
  const parent = chain[chain.length - 2];
  const at = line.path[line.path.length - 1];
  // The first line of a numbered or bulleted item: what is added is another item, not a line inside it.
  const inItem = parent.type === "listItem" && at === 0;
  const list = inItem ? chain[chain.length - 3] : null;
  const itemAt = inItem ? line.path[line.path.length - 2] : -1;

  if (change.action === "replace") {
    node.content = [{ type: "text", text: lines[0] }];
    const rest = lines.slice(1);
    if (list) list.content!.splice(itemAt + 1, 0, ...rest.map(item));
    else parent.content!.splice(at + 1, 0, ...rest.map(paragraph));
  } else if (change.action === "add_after") {
    if (list) list.content!.splice(itemAt + 1, 0, ...lines.map(item));
    else parent.content!.splice(at + 1, 0, ...lines.map(paragraph));
  } else {
    if (list && parent.content!.length === 1) list.content!.splice(itemAt, 1);
    // An item with sub-items keeps an empty first line (they are not lost), and so does a table cell or a section
    // left with no other line.
    else if (inItem || parent.content!.length === 1) node.content = [];
    else parent.content!.splice(at, 1);
    // A list, or a section, left with nothing is taken away.
    for (let i = chain.length - 2; i > 0; i--) {
      if (isList(chain[i]) && !childrenOf(chain[i]).length) chain[i - 1].content!.splice(line.path[i - 1], 1);
    }
  }
  return next as unknown as RichDoc;
}
