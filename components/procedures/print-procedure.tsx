"use client";

import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { printDocument } from "@/components/forms/print-document";
import type { ShownStep } from "@/components/procedures/procedure-text";

// Print / Download PDF of one procedure: straight to the print window of the browser, with a document made for paper,
// like Policies (no web address or date in the corners).

export type ProcedurePaper = {
  serviceName: string;
  title: string;
  line: string;
  intro: string;
  steps: ShownStep[];
};

function Document({ paper }: { paper: ProcedurePaper }) {
  const margin = (
    <tr>
      <td>
        <div className="margin" />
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
              <p className="service">{paper.serviceName}</p>
              <h1>{paper.title}</h1>
              <p className="line">{paper.line}</p>
            </header>
            {paper.intro && <p className="intro">{paper.intro}</p>}
            <ol className="steps">
              {paper.steps.map((s, i) => (
                <li key={i}>
                  <h3>{s.title}</h3>
                  {(s.who || s.where) && <p className="line">{[s.who, s.where].filter(Boolean).join(" · ")}</p>}
                  <ul>
                    {s.does.map((d, n) => (
                      <li key={n}>{d}</li>
                    ))}
                  </ul>
                  {s.then && <p>Then: {s.then}</p>}
                </li>
              ))}
            </ol>
          </td>
        </tr>
      </tbody>
      <tfoot>{margin}</tfoot>
    </table>
  );
}

const CSS = `
@page { size: A4; margin: 0; }
html, body { margin: 0; background: #fff; color: #1F1F1D; }
body { font-family: Inter, "Segoe UI", Arial, sans-serif; font-size: 9.5pt; line-height: 1.45; }
.page { width: 100%; border-collapse: collapse; table-layout: fixed; }
.margin { height: 16mm; }
.content { padding: 0 18mm; vertical-align: top; }
header { border-bottom: 1.5px solid #1F1F1D; padding-bottom: 7px; margin-bottom: 12px; }
.service { margin: 0 0 2px; font-size: 7.5pt; letter-spacing: .06em; text-transform: uppercase; color: #5F5E5A; }
h1 { margin: 0; font-size: 14pt; font-weight: 500; }
.line { margin: 2px 0 0; font-size: 8pt; color: #5F5E5A; }
.intro { white-space: pre-line; }
.steps { padding-left: 5mm; }
.steps > li { margin-top: 10px; break-inside: avoid; page-break-inside: avoid; }
h3 { margin: 0; font-size: 10pt; font-weight: 600; }
ul { margin: 3px 0; padding-left: 5mm; }
p { margin: 3px 0; }
`;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function PrintProcedureButton({ paper }: { paper: ProcedurePaper }) {
  const print = () => {
    const box = document.createElement("div");
    const root = createRoot(box);
    flushSync(() => root.render(<Document paper={paper} />));
    const body = box.innerHTML;
    root.unmount();
    printDocument(
      `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(paper.title)}</title><style>${CSS}</style></head><body>${body}</body></html>`,
    );
  };
  return (
    <Button size="sm" variant="outline" onClick={print}>
      <Printer />
      Print / Download PDF
    </Button>
  );
}
