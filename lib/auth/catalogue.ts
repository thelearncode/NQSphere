import { MENU, isDivider, type MenuEntry } from "@/lib/menu/definition";

// The catalogue of codes (table `authorizations`) grouped like the menu, for the screens where codes are given:
// Roles and Authorizations and the file of a person. Group names and order come from lib/menu/definition.ts, so a
// new block of the menu appears here by itself.

export type CatalogueCode = {
  code: string;
  description: string;
  scope: "platform" | "service";
  moduleCode: string | null;
};

export type LabelledCode = CatalogueCode & { label: string };
export type CodeGroup = { key: string; label: string; codes: LabelledCode[] };

const blockOf = (code: string) => code.split(".")[0];
const entryCodeOf = (code: string) => code.split(".").slice(0, 2).join(".");

type GroupInfo = { key: string; label: string; order: number };

function menuIndex() {
  const groups = new Map<string, GroupInfo>();
  const entries = new Map<string, { label: string; order: number }>();
  let order = 0;

  const add = (key: string, label: string, list: MenuEntry[]) => {
    for (const e of list) {
      if (!e.auth) continue;
      entries.set(e.auth, { label: e.label, order: order++ });
      const block = blockOf(e.auth);
      if (!groups.has(block)) groups.set(block, { key, label, order: groups.size });
    }
  };

  add("general", "General", [...MENU.top, ...MENU.bottom]);
  for (const b of MENU.blocks) if (!isDivider(b)) add(b.key, b.label, b.entries);
  add("communication", "Communication", MENU.communication);
  return { groups, entries };
}

/**
 * What each module opens, in the words of the menu (Irene, 18/12/2026): the blocks of the menu that have a code of the
 * module, in the menu order. The loose entries at the top (Calendar, Approvals) are named one by one. A code that
 * opens no screen (for example "see all the data of the service") is left out.
 */
export function opensByModule(catalogue: CatalogueCode[]): Map<string, string[]> {
  const { groups, entries } = menuIndex();
  const found = new Map<string, Map<string, { label: string; order: number }>>();

  for (const c of catalogue) {
    if (c.scope !== "service" || !c.moduleCode) continue;
    const group = groups.get(blockOf(c.code));
    if (!group) continue;
    const named = group.key === "general" ? entries.get(c.code) : { label: group.label, order: group.order };
    if (!named) continue;
    const key = group.key === "general" ? c.code : group.key;
    if (!found.has(c.moduleCode)) found.set(c.moduleCode, new Map());
    found.get(c.moduleCode)!.set(key, group.key === "general" ? { label: named.label, order: group.order + named.order / 1000 } : named);
  }

  return new Map(
    [...found].map(([module, names]) => [module, [...names.values()].sort((a, b) => a.order - b.order).map((n) => n.label)]),
  );
}

/**
 * The codes grouped by block of the menu, in the order of the menu. A code that opens an entry is shown with the name
 * of the entry; an action (BLOCK.ENTRY.ACTION) goes right after its entry, with its description.
 */
export function groupCodes(catalogue: CatalogueCode[]): CodeGroup[] {
  const { groups, entries } = menuIndex();
  const result = new Map<string, CodeGroup & { order: number }>();

  for (const c of catalogue) {
    const block = blockOf(c.code);
    const info = groups.get(block) ?? { key: block.toLowerCase(), label: block, order: 1000 };
    if (!result.has(info.key)) result.set(info.key, { key: info.key, label: info.label, order: info.order, codes: [] });
    result.get(info.key)!.codes.push({ ...c, label: entries.get(c.code)?.label ?? c.description });
  }

  const codeOrder = (code: string) =>
    entries.get(code)?.order ?? (entries.get(entryCodeOf(code))?.order ?? 10000) + 0.5;

  return [...result.values()]
    .sort((a, b) => a.order - b.order || a.label.localeCompare(b.label))
    .map(({ key, label, codes }) => ({
      key,
      label,
      codes: codes.sort((a, b) => codeOrder(a.code) - codeOrder(b.code) || a.code.localeCompare(b.code)),
    }));
}
