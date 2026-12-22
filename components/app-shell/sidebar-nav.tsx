"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, use, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { isDivider, type Menu, type MenuEntry } from "@/lib/menu/definition";
import { saveOpenBlocks } from "@/lib/menu/open-blocks";
import { MENU_ICONS } from "@/components/app-shell/icons";
import { AREA_ICONS } from "@/lib/menu/areas";
import type { TodoCounts } from "@/lib/todo/types";
import type { CommCounts } from "@/lib/menu/comm-counts";

/**
 * The small number of To do next to an entry (or a closed block: the sum of its entries). Red if any is urgent,
 * orange if not (docs/base-menu-basico.md). Nothing when there is nothing to do.
 */
function TodoCount({ counts, keys, inBlock }: { counts: Promise<TodoCounts>; keys: string[]; inBlock?: boolean }) {
  const all = use(counts);
  let count = 0;
  let red = false;
  for (const k of keys) {
    count += all[k]?.count ?? 0;
    red ||= Boolean(all[k]?.red);
  }
  if (count === 0) return null;
  return (
    <span
      className={cn(
        "flex items-center justify-center rounded-[10px] font-medium",
        inBlock ? "ml-1.5 h-[18px] min-w-[18px] px-[5px] text-[11px]" : "ml-auto h-5 min-w-5 px-1.5 text-[11px]",
        red ? "bg-nq-badbg text-nq-bad" : "bg-nq-warnbg text-nq-warn",
      )}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

/** The red number on an icon of the communication bar: what is new (unread updates...). */
function CommCount({ counts, entryKey }: { counts: Promise<CommCounts>; entryKey: string }) {
  const n = use(counts)[entryKey] ?? 0;
  if (n === 0) return null;
  return (
    <span className="absolute right-3 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-lg bg-nq-badfill px-1 text-[10px] font-medium text-white">
      {n > 99 ? "99+" : n}
    </span>
  );
}

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

/** `inArea`: an entry of a block of the menu: its open state takes the colour of the block (docs/base-diseno.md). */
function NavLink({
  entry,
  active,
  counts,
  inArea,
}: {
  entry: MenuEntry;
  active: boolean;
  counts: Promise<TodoCounts>;
  inArea?: boolean;
}) {
  const Icon = MENU_ICONS[entry.icon];
  return (
    <Link
      href={entry.href}
      className={cn(
        "flex items-center gap-[11px] whitespace-nowrap rounded-lg px-2.5 py-[7px] text-sm text-nq-ink2 hover:bg-nq-hover",
        inArea && "ml-2",
        active && !inArea && "bg-nq-accbg font-medium text-nq-acc hover:bg-nq-accbg",
        active && inArea && "bg-nq-areabg font-medium text-nq-area hover:bg-nq-areabg",
      )}
      aria-current={active ? "page" : undefined}
    >
      <Icon className="size-[19px] shrink-0" strokeWidth={1.75} />
      <span className="truncate">{entry.label}</span>
      <Suspense fallback={null}>
        <TodoCount counts={counts} keys={[entry.key]} />
      </Suspense>
    </Link>
  );
}

/**
 * The menu of the sidebar (only the entries the person may see, already filtered on the server) and the communication bar.
 * `openBlocks`: the blocks open in the cookie, or null the first time (then: the blocks marked defaultOpen).
 */
export function SidebarNav({
  menu,
  openBlocks,
  todoCounts,
  commCounts,
}: {
  menu: Menu;
  openBlocks: string[] | null;
  todoCounts: Promise<TodoCounts>;
  commCounts: Promise<CommCounts>;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState<Set<string>>(() => {
    const initial = new Set(
      openBlocks ?? menu.blocks.flatMap((b) => (!isDivider(b) && b.defaultOpen ? [b.key] : [])),
    );
    // The block of the page that is open starts open, so the person sees where they are.
    for (const b of menu.blocks) {
      if (!isDivider(b) && b.entries.some((e) => isActive(pathname, e.href))) initial.add(b.key);
    }
    return initial;
  });

  function toggle(key: string) {
    const next = new Set(open);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setOpen(next);
    saveOpenBlocks(next);
  }

  return (
    <>
      <nav className="flex-1 overflow-y-auto px-3.5 pb-3.5 [scrollbar-width:thin]" aria-label="Main menu">
        {menu.top.map((e) => (
          <NavLink key={e.key} entry={e} active={isActive(pathname, e.href)} counts={todoCounts} />
        ))}

        {menu.blocks.map((block) => {
          if (isDivider(block)) return <div key={block.key} className="mx-2.5 mb-0.5 mt-4 border-t border-nq-line" />;
          const isOpen = open.has(block.key);
          const AreaIcon = AREA_ICONS[block.key] ? MENU_ICONS[AREA_ICONS[block.key]] : null;
          return (
            // data-area gives the block its colour; data-current gives it to the forms of the open page (app/globals.css).
            <div key={block.key} data-area={block.key} data-current={block.entries.some((e) => isActive(pathname, e.href))}>
              <button
                type="button"
                onClick={() => toggle(block.key)}
                aria-expanded={isOpen}
                className="mb-[3px] mt-2.5 flex w-full items-center gap-[11px] rounded-lg px-2.5 py-1.5 text-left text-sm font-semibold text-nq-area hover:bg-nq-hover"
              >
                {AreaIcon && (
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-[7px] bg-nq-areabg text-nq-area">
                    <AreaIcon className="size-[15px]" strokeWidth={1.75} />
                  </span>
                )}
                {block.label}
                {!isOpen && (
                  <Suspense fallback={null}>
                    <TodoCount counts={todoCounts} keys={block.entries.map((e) => e.key)} inBlock />
                  </Suspense>
                )}
                <ChevronDown
                  className={cn("ml-auto size-3.5 transition-transform", !isOpen && "-rotate-90")}
                  strokeWidth={1.75}
                />
              </button>
              {/* Option B of the block names (Irene, 21/12/2026: "vamos a probar la b"): the name in bold and in the colour
                  of the area, and a thin line of that colour down its entries, so they hang from the name. The line is
                  under the centre of the tile (10px + half of 24px = 22px). */}
              {isOpen && (
                <div className="mb-1 ml-[21px] mt-0.5 border-l-2 border-nq-area">
                  {block.entries.map((e) => (
                    <NavLink key={e.key} entry={e} active={isActive(pathname, e.href)} counts={todoCounts} inArea />
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {menu.bottom.length > 0 && <div className="mx-2.5 mb-0.5 mt-4 border-t border-nq-line" />}
        {menu.bottom.map((e) => (
          <NavLink key={e.key} entry={e} active={isActive(pathname, e.href)} counts={todoCounts} />
        ))}
      </nav>

      {menu.communication.length > 0 && (
        <div
          // On a phone it stays fixed at the bottom of the screen, also with the menu closed (mobile-menu.tsx).
          className="grid gap-1 border-t border-nq-line px-3.5 pb-3 pt-2.5 max-md:visible max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-40 max-md:bg-white max-md:pb-[max(0.75rem,env(safe-area-inset-bottom))]"
          style={{ gridTemplateColumns: `repeat(${menu.communication.length}, minmax(0, 1fr))` }}
        >
          {menu.communication.map((e) => {
            const Icon = MENU_ICONS[e.icon];
            const active = isActive(pathname, e.href);
            return (
              <Link
                key={e.key}
                href={e.href}
                title={e.label}
                className={cn(
                  "relative flex flex-col items-center gap-[3px] rounded-lg pb-1.5 pt-[7px] text-[11px] text-nq-ink2 hover:bg-nq-hover",
                  active && "bg-nq-accbg text-nq-acc hover:bg-nq-accbg",
                )}
              >
                <Icon className="size-5" strokeWidth={1.75} />
                {e.shortLabel ?? e.label}
                <Suspense fallback={null}>
                  <CommCount counts={commCounts} entryKey={e.key} />
                </Suspense>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
