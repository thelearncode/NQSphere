"use client";

import { createContext, use, useEffect, useState } from "react";
import { Menu } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The side menu on a phone (below the md breakpoint, 768 px): hidden, opened with the Menu button at the top left of
 * the page, over the page. The communication bar stays fixed at the bottom of the screen (sidebar-nav.tsx).
 * On a wide screen nothing changes: the menu is always there. (Claude, 06/12/2026, docs/base-menu-basico.md.)
 *
 * Tapping a link inside the menu closes it. No usePathname here: the provider wraps the whole frame outside
 * <Suspense>, and reading the URL there blocks prerendering of dynamic routes (cacheComponents).
 */
const MobileMenuContext = createContext<{ open: boolean; setOpen: (open: boolean) => void }>({
  open: false,
  setOpen: () => {},
});

export function MobileMenuProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return <MobileMenuContext value={{ open, setOpen }}>{children}</MobileMenuContext>;
}

/** The Menu button, only on a phone. */
export function MobileMenuButton() {
  const { open, setOpen } = use(MobileMenuContext);
  return (
    <button
      type="button"
      onClick={() => setOpen(!open)}
      aria-label="Menu"
      aria-expanded={open}
      className="-ml-1.5 rounded-md p-1.5 text-nq-ink2 hover:bg-nq-hover hover:text-nq-ink md:hidden"
    >
      <Menu className="size-[22px]" strokeWidth={1.75} />
    </button>
  );
}

/**
 * The aside of the frame. On a wide screen: the sticky white column. On a phone: a panel over the page from the left,
 * hidden (but the communication bar inside it stays visible: `max-md:visible` in sidebar-nav.tsx) until the Menu
 * button opens it; tapping outside closes it.
 */
export function ShellAside({ children }: { children: React.ReactNode }) {
  const { open, setOpen } = use(MobileMenuContext);
  return (
    <>
      {open && (
        <div className="fixed inset-0 z-30 bg-black/30 md:hidden" onClick={() => setOpen(false)} aria-hidden="true" />
      )}
      <aside
        // A link chosen in the menu (or the communication bar) closes it: the new page shows at once.
        onClick={(e) => {
          if (open && (e.target as HTMLElement).closest("a")) setOpen(false);
        }}
        className={cn(
          "flex flex-col border-r border-nq-line bg-white md:sticky md:top-0 md:h-svh",
          "max-md:fixed max-md:inset-y-0 max-md:left-0 max-md:z-40 max-md:w-[280px] max-md:max-w-[85vw] max-md:pb-16",
          open ? "max-md:shadow-xl" : "max-md:invisible",
        )}
      >
        {children}
      </aside>
    </>
  );
}
