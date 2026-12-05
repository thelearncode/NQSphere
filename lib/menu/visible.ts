import { MENU, isDivider, type Menu, type MenuBlock, type MenuDivider, type MenuEntry } from "@/lib/menu/definition";

/** May a person with these codes see (and open) this entry? `setUp` = the person has a row in app_users. */
export function canSeeEntry(entry: MenuEntry, codes: ReadonlySet<string>, setUp: boolean): boolean {
  if (!setUp) return entry.auth === null;
  return entry.auth === null || codes.has(entry.auth) || (entry.alsoAuth !== undefined && codes.has(entry.alsoAuth));
}

/** The menu of one person: only the entries they may see, no empty blocks, no line at the start, the end or twice in a row. */
export function visibleMenu(codes: ReadonlySet<string>, setUp: boolean, menu: Menu = MENU): Menu {
  const keep = (entries: MenuEntry[]) => entries.filter((e) => canSeeEntry(e, codes, setUp));

  const items: (MenuBlock | MenuDivider)[] = [];
  for (const item of menu.blocks) {
    if (isDivider(item)) {
      if (items.length > 0 && !isDivider(items[items.length - 1])) items.push(item);
      continue;
    }
    const entries = keep(item.entries);
    if (entries.length > 0) items.push({ ...item, entries });
  }
  while (items.length > 0 && isDivider(items[items.length - 1])) items.pop();

  return {
    top: keep(menu.top),
    blocks: items,
    bottom: keep(menu.bottom),
    communication: keep(menu.communication),
  };
}
