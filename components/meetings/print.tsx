"use client";

import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { printDocument } from "@/components/forms/print-document";

// Print / Download PDF of a decision, an agenda or minutes: the same shape of paper as Policies (docs/base-policies.md,
// "Imprimir"): no browser header or footer, margins on every sheet, small text.

export type PaperSection = { title: string; lines: string[] };
export type PaperDoc = { service: string; title: string; line: string; sections: PaperSection[] };

function Sheet({ doc }: { doc: PaperDoc }) {
  const margin = (
    <tr>
      <td>
        <div className="m" />
      </td>
    </tr>
  );
  return (
    <table className="page">
      <thead>{margin}</thead>
      <tbody>
        <tr>
          <td className="content">
            <header>
              <p className="service">{doc.service}</p>
              <h1>{doc.title}</h1>
              {doc.line && <p className="line">{doc.line}</p>}
            </header>
            {doc.sections.map((s, i) => (
              <section key={i}>
                <h2>{s.title}</h2>
                {s.lines.filter(Boolean).map((l, n) => (
                  <p key={n}>{l}</p>
                ))}
              </section>
            ))}
          </td>
        </tr>
      </tbody>
      <tfoot>{margin}</tfoot>
    </table>
  );
}

const CSS = `
@page { size: A4; margin: 0; }
* { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
html, body { margin: 0; background: #fff; color: #1F1F1D; }
body { font-family: Inter, "Segoe UI", Arial, sans-serif; font-size: 9pt; line-height: 1.45; }
.page { width: 100%; border-collapse: collapse; table-layout: fixed; }
.m { height: 16mm; }
.content { padding: 0 18mm; vertical-align: top; }
header { border-bottom: 1.5px solid #1F1F1D; padding-bottom: 7px; margin-bottom: 12px; }
.service { margin: 0 0 2px; font-size: 7.5pt; letter-spacing: .06em; text-transform: uppercase; color: #5F5E5A; }
h1 { margin: 0; font-size: 14pt; font-weight: 500; line-height: 1.25; }
.line { margin: 4px 0 0; font-size: 8pt; color: #5F5E5A; }
section + section { margin-top: 12px; }
h2 { margin: 0 0 5px; padding-bottom: 3px; border-bottom: 0.75px solid #D6D4CC; font-size: 9pt; font-weight: 600; break-after: avoid; page-break-after: avoid; }
p { margin: 0 0 3px; white-space: pre-line; orphans: 3; widows: 3; }
`;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function PrintButton({ doc }: { doc: PaperDoc }) {
  const print = () => {
    const box = document.createElement("div");
    const root = createRoot(box);
    flushSync(() => root.render(<Sheet doc={doc} />));
    const body = box.innerHTML;
    root.unmount();
    printDocument(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(doc.title)}</title>
<style>${CSS}</style></head><body>${body}</body></html>`);
  };
  return (
    <Button size="sm" variant="outline" onClick={print}>
      <Printer />
      Print / Download PDF
    </Button>
  );
}
