"use client";

import { useEffect, useState } from "react";
import { MessageSquarePlus } from "lucide-react";
import { Modal } from "@/components/app-shell/modal";
import { LogPanel } from "@/components/educator-log/log-panel";
import { LOG_EVENT, type LogOpen } from "@/components/educator-log/log-events";

/**
 * "Log", top right next to the bell, on every page (Irene, 19-20/12/2026; docs/base-notas-educadora.md): a coordinator
 * writes a note, logs a contact or sets a to do for an educator without leaving what they were doing. Also opened by the
 * buttons of her file with her already chosen.
 */
export function LogButton({ today }: { today: string }) {
  const [open, setOpen] = useState(false);
  const [preset, setPreset] = useState<LogOpen>({});
  // Each opening starts a new form: the panel only exists while the window is open.
  const [round, setRound] = useState(0);

  useEffect(() => {
    function onOpen(e: Event) {
      setPreset((e as CustomEvent<LogOpen>).detail ?? {});
      setRound((n) => n + 1);
      setOpen(true);
    }
    window.addEventListener(LOG_EVENT, onOpen);
    return () => window.removeEventListener(LOG_EVENT, onOpen);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setPreset({});
          setRound((n) => n + 1);
          setOpen(true);
        }}
        className="flex items-center gap-1.5 rounded-full border border-nq-line2 bg-white px-3 py-1.5 text-[13px] text-nq-ink hover:bg-nq-hover"
        title="Write a note, log a contact or set a to do for an educator"
      >
        <MessageSquarePlus className="size-4 text-nq-acc" strokeWidth={1.75} />
        Log
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Log something about an educator">
        <LogPanel key={round} today={today} preset={preset} onClose={() => setOpen(false)} />
      </Modal>
    </>
  );
}
