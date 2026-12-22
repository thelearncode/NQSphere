"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

// Nothing written is lost by leaving a sheet (Irene, 22/12/2026: "no debe perder lo que haya añadido. O se va grabando, o
// que avise"). Following a link of the app with changes not saved: the screen saves them first (`save`) or, if it has no
// way to save on its own, asks. Closing or reloading the tab always asks (the browser's own message).

/** `save` answers false when it could not: the person stays on the sheet, with the error it shows. */
export function useUnsavedChanges(dirty: boolean, save?: () => Promise<boolean>) {
  const router = useRouter();
  const saving = useRef(save);
  useEffect(() => {
    saving.current = save;
  });

  useEffect(() => {
    if (!dirty) return;
    const beforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    // Caught before the link does anything (capture, on the whole page: the menu too).
    const click = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as HTMLElement | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
      const to = new URL(link.href, window.location.href);
      if (to.origin !== window.location.origin || (to.pathname === window.location.pathname && to.search === window.location.search)) return;
      const own = saving.current;
      if (!own) {
        if (!window.confirm("You have changes that are not saved. Leave without saving them?")) {
          e.preventDefault();
          e.stopPropagation();
        }
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      void own().then((ok) => {
        if (ok) router.push(`${to.pathname}${to.search}${to.hash}`);
      });
    };
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", click, true);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", click, true);
    };
  }, [dirty, router]);
}
