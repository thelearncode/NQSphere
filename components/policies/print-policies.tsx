"use client";

import { useState, useTransition } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/app-shell/form-parts";
import { printDocument } from "@/components/forms/print-document";
import { PolicyDates, PolicyText } from "@/components/policies/policy-text";
import { manualToPrint } from "@/lib/policies/actions";
import type { Paper, PaperPolicy } from "@/lib/policies/paper";
import { labelOf } from "@/lib/policies/types";

// Print / Download PDF of Policies: straight to the print window of the browser, with a document made for paper
// (Irene, 08/12/2026: "deberia ya salir la opcion de imprimir... no pie con web, no cabecera con dia y fecha, respeta
// margenes, tamano de letra mas pequeno"). Made like the forms (lib/forms/print-html.ts): the page has no margin, so
// the browser has nowhere to put its header and footer, and an empty row repeated on every page makes the margins.
// The text is drawn with the same pieces as on screen.

/** A page of its own that goes on as long as it needs, with its margins on every sheet. */
function Sheet({ children }: { children: React.ReactNode }) {
  const margin = (
    <tr>
      <td>
        <div className="nqp-margin" />
      </td>
    </tr>
  );
  return (
    <table className="nqp-page">
      <thead>{margin}</thead>
      <tbody>
        <tr>
          <td className="nqp-content">{children}</td>
        </tr>
      </tbody>
      <tfoot>{margin}</tfoot>
    </table>
  );
}

function Head({ service, title, line }: { service: string; title: string; line: string }) {
  return (
    <header className="nqp-head">
      <p className="nqp-service">{service}</p>
      <h1>{title}</h1>
      {line && <p className="nqp-line">{line}</p>}
    </header>
  );
}

function Policy({ service, policy }: { service: string; policy: PaperPolicy }) {
  return (
    <Sheet>
      <Head service={service} title={labelOf(policy)} line={policy.line} />
      <div className="nqp-text">
        <PolicyText parts={policy.parts} />
      </div>
      {policy.dates && (
        <div className="nqp-dates">
          <PolicyDates {...policy.dates} />
        </div>
      )}
    </Sheet>
  );
}

function Document({ paper }: { paper: Paper }) {
  return (
    <>
      {paper.manual && (
        <>
          <Sheet>
            <div className="nqp-cover">
              <p className="nqp-service">{paper.serviceName}</p>
              <h1>Policies and procedures</h1>
              <p className="nqp-line">As in force on {paper.manual.asAt}</p>
            </div>
          </Sheet>
          <Sheet>
            <Head service={paper.serviceName} title="Contents" line="" />
            <table className="nqp-contents">
              <tbody>
                {paper.policies.map((p, i) => (
                  <tr key={i}>
                    <td>{p.number}</td>
                    <td>{p.title}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Sheet>
        </>
      )}
      {paper.policies.map((p, i) => (
        <Policy key={i} service={paper.serviceName} policy={p} />
      ))}
    </>
  );
}

/** The numbering of the manuals (1.0, 1.1, a) lives in globals.css (.nq-clauses): the paper takes the same rules. */
function clauseRules(): string {
  const found: string[] = [];
  const walk = (rules: CSSRuleList) => {
    for (const rule of Array.from(rules)) {
      if (rule instanceof CSSStyleRule && rule.selectorText.includes(".nq-clauses")) found.push(rule.cssText);
      else if ("cssRules" in rule) walk((rule as CSSGroupingRule).cssRules);
    }
  };
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      walk(sheet.cssRules);
    } catch {
      // A style sheet of another site can't be read: it has none of these rules.
    }
  }
  return found.join("\n");
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function printPolicies(paper: Paper) {
  const box = document.createElement("div");
  const root = createRoot(box);
  flushSync(() => root.render(<Document paper={paper} />));
  const body = box.innerHTML;
  root.unmount();
  const title = paper.manual ? `${paper.serviceName} - Policies and procedures` : labelOf(paper.policies[0]);
  printDocument(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>${PAPER_CSS}${clauseRules()}</style></head><body>${body}</body></html>`);
}

/** On the page of one policy: what is on screen. */
export function PrintPolicyButton({ paper }: { paper: Paper }) {
  return (
    <Button size="sm" variant="outline" onClick={() => printPolicies(paper)}>
      <Printer />
      Print / Download PDF
    </Button>
  );
}

/** On the list: the manual in force today, read when it is asked for. */
export function PrintManualButton() {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const print = () =>
    start(async () => {
      setError(null);
      const paper = await manualToPrint();
      if ("error" in paper) setError(paper.error);
      else printPolicies(paper);
    });
  return (
    <>
      <FormError message={error} />
      <Button size="sm" variant="outline" disabled={pending} onClick={print}>
        <Printer />
        {pending ? "Preparing…" : "Print / Download manual"}
      </Button>
    </>
  );
}

// Its own styles: the printed sheet does not depend on the styles of the screen.
const PAPER_CSS = `
@page { size: A4; margin: 0; }
* { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
html, body { margin: 0; background: #fff; color: #1F1F1D; }
body { font-family: Inter, "Segoe UI", Arial, sans-serif; font-size: 9pt; line-height: 1.45; }
.nqp-page { width: 100%; border-collapse: collapse; table-layout: fixed; }
.nqp-page + .nqp-page { break-before: page; page-break-before: always; }
.nqp-margin { height: 16mm; }
.nqp-content { padding: 0 18mm; vertical-align: top; }
.nqp-head { border-bottom: 1.5px solid #1F1F1D; padding-bottom: 7px; margin-bottom: 12px; }
.nqp-service { margin: 0 0 2px; font-size: 7.5pt; letter-spacing: .06em; text-transform: uppercase; color: #5F5E5A; }
.nqp-head h1 { margin: 0; font-size: 14pt; font-weight: 500; line-height: 1.25; }
.nqp-line { margin: 4px 0 0; font-size: 8pt; color: #5F5E5A; }
.nqp-text section + section { margin-top: 12px; }
.nqp-text h2 { margin: 0 0 5px; padding-bottom: 3px; border-bottom: 0.75px solid #D6D4CC; font-size: 8pt; font-weight: 600;
  letter-spacing: .06em; text-transform: uppercase; color: #0F3D6B; break-after: avoid; page-break-after: avoid; }
.nqp-text h3 { margin: 8px 0 2px; font-size: 9pt; font-weight: 600; break-after: avoid; page-break-after: avoid; }
.nqp-text p { margin: 0; min-height: 1.45em; orphans: 3; widows: 3; }
.nqp-text ul, .nqp-text ol { margin: 0; padding-left: 6mm; }
.nqp-text li { margin-top: 2px; }
.nq-clauses > * + * { margin-top: 5px; }
.nq-clauses > ol > li + li { margin-top: 7px; }
.nqp-text a { color: #185FA5; }
.nqp-text table { width: 100%; border-collapse: collapse; font-size: 8pt; }
.nqp-text td, .nqp-text th { border: 0.75px solid #C9C7BF; padding: 4px 6px; text-align: left; vertical-align: top; }
.nqp-text th { background: #F4F3EF; font-weight: 600; }
.nqp-text tr { break-inside: avoid; page-break-inside: avoid; }
.nqp-dates dl { margin: 16px 0 0; border-top: 0.75px solid #1F1F1D; font-size: 8pt; break-inside: avoid; page-break-inside: avoid; }
.nqp-dates dl > div { display: flex; gap: 10px; padding: 4px 0; border-bottom: 0.75px solid #D6D4CC; }
.nqp-dates dt { width: 30mm; flex: none; font-weight: 600; }
.nqp-dates dd { margin: 0; white-space: pre-line; }
.nqp-cover { margin-top: 70mm; border-bottom: 1.5px solid #1F1F1D; padding-bottom: 10px; }
.nqp-cover h1 { margin: 6px 0 0; font-size: 24pt; font-weight: 500; }
.nqp-contents { width: 100%; border-collapse: collapse; }
.nqp-contents td { padding: 4px 0; border-bottom: 0.75px solid #E4E2DA; vertical-align: top; }
.nqp-contents td:first-child { width: 16mm; color: #5F5E5A; }
.nqp-contents tr { break-inside: avoid; page-break-inside: avoid; }
`;
