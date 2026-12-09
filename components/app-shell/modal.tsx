"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";

/**
 * A window over the page (the browser's own <dialog>: Esc closes it, the page behind can't be clicked).
 * The content is only drawn while it is open, so a form inside starts empty every time.
 */
export function Modal({
  open,
  onClose,
  title,
  wide,
  reading,
  locked,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  /** A big window (e.g. a file next to its data). */
  wide?: boolean;
  /** As wide as a page of text (e.g. a policy over a course). */
  reading?: boolean;
  /** While something is going on that must not be left half way: no X, and Esc does not close it. */
  locked?: boolean;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
    // Leaving the page with the window open: Next keeps the old page hidden, and a window left open there would keep
    // blocking every click on the new one (seen by Irene, 08/12/2026, creating a course).
    return () => {
      if (dialog.open) dialog.close();
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      // The browser tells later: if the window has been opened again meanwhile, it is not a close.
      onCancel={(e) => {
        if (locked) e.preventDefault();
      }}
      onClose={() => {
        if (ref.current?.open) return;
        // A second Esc closes it whatever the page says: it is opened again.
        if (locked && open) ref.current?.showModal();
        else onClose();
      }}
      className={`w-full ${wide ? "max-w-5xl" : reading ? "max-w-3xl" : "max-w-md"} rounded-[14px] border border-nq-line bg-white p-0 text-nq-ink shadow-xl backdrop:bg-black/30`}
    >
      <div className="flex items-center justify-between border-b border-nq-line px-5 py-3.5">
        <h2 className="text-base font-medium">{title}</h2>
        {!locked && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-md p-1 text-nq-ink3 hover:bg-nq-hover hover:text-nq-ink2"
          >
            <X className="size-4" strokeWidth={1.75} />
          </button>
        )}
      </div>
      <div className="px-5 py-4">{open && children}</div>
    </dialog>
  );
}
