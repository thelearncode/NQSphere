"use client";

import { useState } from "react";
import { Settings } from "lucide-react";
import { Modal } from "@/components/app-shell/modal";

// The wheel next to the title of a screen, with the settings of that module (Irene, 08/12/2026: what a service decides
// is changed where it is used, not in one screen of settings; docs/base-growth-plan.md). For any module: it gives the
// button and the window, and each module draws its own form inside.

export function SettingsGear({ title, children }: { title: string; children: (close: () => void) => React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title={title}
        aria-label={title}
        className="rounded-md p-1.5 text-nq-ink3 hover:bg-nq-hover hover:text-nq-ink2"
      >
        <Settings className="size-4" strokeWidth={1.75} />
      </button>
      <Modal open={open} onClose={close} title={title}>
        {children(close)}
      </Modal>
    </>
  );
}
