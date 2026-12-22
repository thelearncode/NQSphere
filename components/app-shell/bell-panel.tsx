"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, X } from "lucide-react";

// The bell opens To do in a panel on the right, like "Chat with …" (components/chat/chat-panel.tsx): the person stays
// where they are, with what they were writing (Irene, 22/12/2026; docs/base-todo-aprobaciones.md). "View all" goes to the
// page /todo. The rows come already drawn from the server (header-actions.tsx): one list for every role.

export function BellPanel({ badge, children }: { badge: React.ReactNode; children: React.ReactNode }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);

  // Not a modal window: it closes with Escape or with a click anywhere else.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onPointer = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!panel.current?.contains(target) && !button.current?.contains(target)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  return (
    <>
      <button
        ref={button}
        type="button"
        onClick={() => {
          // The frame is not read again when moving between pages: read it now, so the list is the one of this moment.
          // A refresh keeps what is written in the page.
          if (!open) router.refresh();
          setOpen(!open);
        }}
        className="relative rounded-md p-0.5 hover:text-nq-ink"
        aria-label="To do"
        aria-expanded={open}
        title="To do"
      >
        <Bell className="size-[22px]" strokeWidth={1.75} />
        {badge}
      </button>
      {open &&
        createPortal(
          <aside
            ref={panel}
            aria-label="To do"
            // A click on a button of a row (or on "View all") goes there: the panel closes.
            onClick={(e) => {
              if ((e.target as HTMLElement).closest("a")) setOpen(false);
            }}
            className="fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l border-nq-line bg-white text-sm text-nq-ink shadow-xl sm:w-[420px]"
          >
            <div className="flex items-center justify-between border-b border-nq-line px-4 py-3">
              <h2 className="text-base font-medium">To do</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="rounded-md p-1 text-nq-ink3 hover:bg-nq-hover hover:text-nq-ink">
                <X className="size-5" strokeWidth={1.75} />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">{children}</div>
            <div className="border-t border-nq-line px-4 py-3 text-center">
              <Link href="/todo" className="text-[13px] font-medium text-nq-acc hover:underline">
                View all
              </Link>
            </div>
          </aside>,
          document.body,
        )}
    </>
  );
}
