"use client";

import { useState, useTransition } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/app-shell/form-parts";
import { printDocument } from "@/components/forms/print-document";
import { ProcedureDiagram } from "@/components/procedures/procedure-diagram";
import { proceduresToPrint } from "@/lib/procedures/actions";
import type { ProcedurePaper } from "@/lib/procedures/types";

export type { ProcedurePaper };

// Print / Download PDF of one procedure, or of all of them: straight to the print window of the browser, with a
// document made for paper, like Policies (no web address or date in the corners). As riskcare printed them (Irene,
// 10/12/2026): every sheet repeats "service · procedure · version", the data of the procedure goes first, the diagram
// of the steps on its own sheet, then the steps; a step is never cut in two. All of them: a cover with the index, and
// each procedure from a new sheet.

function Procedure({ paper, n }: { paper: ProcedurePaper; n: number }) {
  const margin = (
    <tr>
      <td>
        <div className="margin" />
      </td>
    </tr>
  );
  const diagram = paper.steps.length > 0;
  return (
    <table className="page">
      <thead>
        {margin}
        <tr>
          <td className="content">
            <p className="running">{paper.running}</p>
          </td>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td className="content">
            <header>
              <p className="service">{paper.serviceName}</p>
              <h1>{paper.title}</h1>
              <p className="line">{paper.line}</p>
            </header>
            {paper.facts.length > 0 && (
              <dl className="facts">
                {paper.facts.map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            )}
            {paper.intro && <p className="intro">{paper.intro}</p>}
            {diagram && (
              <section className="sheet">
                <h2>Diagram of the steps</h2>
                <ProcedureDiagram steps={paper.steps} flow={paper.flow} id={String(n)} />
              </section>
            )}
            <section className={diagram ? "sheet" : undefined}>
              <h2>Steps</h2>
              <ol className="steps">
                {paper.steps.map((s, i) => (
                  <li key={i}>
                    <h3>{s.title}</h3>
                    {s.why && <p className="why">Why: {s.why}</p>}
                    {(s.who || s.where) && <p className="line">{[s.who, s.where].filter(Boolean).join(" · ")}</p>}
                    <ul>
                      {s.does.map((d, k) => (
                        <li key={k}>{d}</li>
                      ))}
                    </ul>
                    {s.then && <p>Then: {s.then}</p>}
                  </li>
                ))}
              </ol>
            </section>
          </td>
        </tr>
      </tbody>
      <tfoot>{margin}</tfoot>
    </table>
  );
}

function Cover({ serviceName, asAt, papers }: { serviceName: string; asAt: string; papers: ProcedurePaper[] }) {
  return (
    <div className="cover-page">
      <div className="cover">
        <p className="service">{serviceName}</p>
        <h1>Procedures</h1>
        <p className="line">As at {asAt}</p>
      </div>
      <ol className="index">
        {papers.map((p, i) => (
          <li key={i}>
            {p.title}
            <span>{p.line.replace(/^Procedure · /, "")}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

// Its own styles: the printed sheet does not depend on the styles of the screen.
const CSS = `
@page { size: A4; margin: 0; }
* { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
html, body { margin: 0; background: #fff; color: #1F1F1D; }
body { font-family: Inter, "Segoe UI", Arial, sans-serif; font-size: 9.5pt; line-height: 1.45; }
.page { width: 100%; border-collapse: collapse; table-layout: fixed; }
.page + .page, .cover-page + .page { break-before: page; page-break-before: always; }
.margin { height: 16mm; }
.content { padding: 0 18mm; vertical-align: top; }
.running { margin: 0 0 8px; padding-bottom: 3px; border-bottom: .5px solid #B4B2A9; font-size: 7pt; letter-spacing: .04em; text-transform: uppercase; color: #5F5E5A; }
header { border-bottom: 1.5px solid #1F1F1D; padding-bottom: 7px; margin-bottom: 12px; }
.service { margin: 0 0 2px; font-size: 7.5pt; letter-spacing: .06em; text-transform: uppercase; color: #5F5E5A; }
h1 { margin: 0; font-size: 14pt; font-weight: 500; }
h2 { margin: 0 0 8px; font-size: 11pt; font-weight: 600; break-after: avoid; }
.line { margin: 2px 0 0; font-size: 8pt; color: #5F5E5A; }
.facts { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 14px; margin: 0 0 10px; }
.facts dt { font-size: 7pt; letter-spacing: .05em; text-transform: uppercase; color: #5F5E5A; }
.facts dd { margin: 0; }
.intro { white-space: pre-line; }
.sheet { break-before: page; page-break-before: always; }
.diagram { display: block; max-height: 235mm; }
.steps { padding-left: 5mm; }
.steps > li { margin-top: 10px; break-inside: avoid; page-break-inside: avoid; }
h3 { margin: 0; font-size: 10pt; font-weight: 600; }
ul { margin: 3px 0; padding-left: 5mm; }
p { margin: 3px 0; }
.why { color: #5F5E5A; font-style: italic; }
.cover-page { padding: 16mm 18mm; }
.cover { margin-top: 70mm; border-bottom: 1.5px solid #1F1F1D; padding-bottom: 10px; }
.cover h1 { margin: 6px 0 0; font-size: 24pt; }
.index { margin: 14mm 0 0; padding-left: 6mm; }
.index li { margin: 4px 0; }
.index span { margin-left: 8px; color: #5F5E5A; font-size: 8pt; }
`;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function print(title: string, node: React.ReactNode) {
  const box = document.createElement("div");
  const root = createRoot(box);
  flushSync(() => root.render(node));
  const body = box.innerHTML;
  root.unmount();
  printDocument(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title><style>${CSS}</style></head><body>${body}</body></html>`);
}

export function PrintProcedureButton({ paper }: { paper: ProcedurePaper }) {
  return (
    <Button size="sm" variant="outline" onClick={() => print(paper.title, <Procedure paper={paper} n={0} />)}>
      <Printer />
      Print / Download PDF
    </Button>
  );
}

/** Every procedure the person can read, together (Irene, 10/12/2026), like the manual of Policies. */
export function PrintAllProceduresButton({ serviceId, area }: { serviceId?: string; area?: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = () =>
    start(async () => {
      setError(null);
      const all = await proceduresToPrint(serviceId, area);
      if ("error" in all) setError(all.error);
      else
        print(
          `${all.serviceName} procedures${area ? ` · ${area}` : ""}`,
          <>
            <Cover serviceName={all.serviceName} asAt={all.asAt} papers={all.papers} />
            {all.papers.map((p, i) => (
              <Procedure key={i} paper={p} n={i} />
            ))}
          </>,
        );
    });
  return (
    <>
      <FormError message={error} />
      <Button size="sm" variant="outline" disabled={pending} onClick={run}>
        <Printer />
        {pending ? "Preparing…" : area ? "Print / Download this area" : "Print / Download all"}
      </Button>
    </>
  );
}
