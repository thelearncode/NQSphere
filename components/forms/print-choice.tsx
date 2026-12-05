"use client";

import { useState } from "react";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/app-shell/modal";
import { formatDate } from "@/lib/date-format";
import { printHtml, type PrintInput } from "@/lib/forms/print-html";
import { printDocument } from "@/components/forms/print-document";

/** One thing to tick: one sheet (her professional details) or several (one per animal). */
export type PrintOption = {
  key: string;
  label: string;
  sheets: PrintInput[];
  /** Not ticked at first (Other Adults: each person's sheet; the list on one page is: docs/base-other-adults.md). */
  off?: boolean;
};

/**
 * Print / Download PDF of a file with several sheets (the file of an educator: her professional details, her home, her
 * animals (one sheet each) and, as they are built, transport, other adults and digital devices). The person ticks what
 * goes on paper:
 * one document, each sheet on its own pages (Irene, 04/12/2026: "se puede querer imprimir lo básico, o cualquiera de
 * estos menús").
 */
export function PrintChoice({ options, documentTitle }: { options: PrintOption[]; documentTitle: string }) {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<string[]>(options.filter((o) => !o.off).map((o) => o.key));

  function print() {
    const sheets = options
      .filter((o) => picked.includes(o.key))
      .flatMap((o) => o.sheets)
      .map((sheet) => ({
        ...sheet,
        lines: [...sheet.lines, ["Printed", formatDate(new Date(), sheet.dateFormat, sheet.timeZone)]] as [string, string][],
      }));
    if (sheets.length === 0) return;
    printDocument(printHtml(sheets, documentTitle));
    setOpen(false);
  }

  if (options.length === 0) return null;
  return (
    <>
      <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Printer className="size-4" strokeWidth={1.75} /> Print / Download PDF
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title="What do you want to print?">
        <div className="space-y-3.5">
          <ul className="space-y-2">
            {options.map((o) => (
              <li key={o.key}>
                <label className="flex items-center gap-2.5 text-sm">
                  <input
                    type="checkbox"
                    checked={picked.includes(o.key)}
                    onChange={(e) =>
                      setPicked(e.target.checked ? [...picked, o.key] : picked.filter((k) => k !== o.key))
                    }
                    className="size-4 accent-nq-acc"
                  />
                  {o.label}
                </label>
              </li>
            ))}
          </ul>
          <p className="text-xs text-nq-ink3">Each one starts on a new page. In the print window, choose &quot;Save as PDF&quot; to download it.</p>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="button" disabled={picked.length === 0} onClick={print}>
              Print
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
