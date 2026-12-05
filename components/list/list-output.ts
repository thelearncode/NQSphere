// Export and Print of a list (components/list/data-list.tsx; Irene, 05/12/2026, docs/base-reports.md): what goes out is
// what the list shows at that moment (its filters, search and sort), never more. Pure: builds the file and the paper;
// the list downloads or prints them. Browser only (it uses Blob and the hidden print frame).

import { printDocument } from "@/components/forms/print-document";

export type OutputTable = {
  title: string;
  /** Under the title: who it covers, the filters on. */
  lines: string[];
  headers: string[];
  rows: string[][];
  /** "12 people". */
  count: string;
};

const csvCell = (s: string) => (/[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);

/**
 * Downloads the list as a .csv file that Excel opens as it is (UTF-8 with its mark, so names with accents read well).
 * A plain file, without a library: enough for a list; a real .xlsx can come later if a report needs formats or sheets.
 */
export function downloadCsv(table: OutputTable, fileName: string) {
  const text = [table.headers, ...table.rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
  const blob = new Blob(["﻿", text], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${fileName}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * Prints the list as a document made for paper: title, who and which filters, the table, how many rows.
 * No header or footer of the browser (date, address, page number; Irene, 05/12/2026, as the forms in base-hojas-pdf.md):
 * the page has no margin, so the browser has nowhere to put them, and an empty row repeated at the top and the bottom
 * of every page (the head and foot of an outer table) makes the margin instead.
 */
export function printTable(table: OutputTable) {
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(table.title)}</title><style>
@page { size: A4 landscape; margin: 0; }
* { box-sizing: border-box; }
body { font-family: Inter, system-ui, sans-serif; color: #1f2328; font-size: 10.5px; margin: 0; padding: 0 12mm; }
.nqp-page { width: 100%; border-collapse: collapse; }
.nqp-page > thead > tr > td, .nqp-page > tfoot > tr > td { height: 12mm; padding: 0; border: 0; }
.nqp-page > tbody > tr > td { padding: 0; border: 0; }
h1 { font-size: 17px; font-weight: 600; margin: 0 0 4px; }
.lines { color: #5b6169; margin: 0 0 12px; }
.lines p { margin: 1px 0; }
table.nqp-list { width: 100%; border-collapse: collapse; }
thead { display: table-header-group; }
tfoot { display: table-footer-group; }
th { text-align: left; font-weight: 600; color: #5b6169; border-bottom: 1.5px solid #c9ccd1; padding: 5px 6px; }
td { border-bottom: 1px solid #e4e6e9; padding: 5px 6px; vertical-align: top; }
tr { break-inside: avoid; }
.count { margin-top: 8px; color: #5b6169; }
</style></head><body>
<table class="nqp-page"><thead><tr><td></td></tr></thead><tfoot><tr><td></td></tr></tfoot><tbody><tr><td>
<h1>${esc(table.title)}</h1>
<div class="lines">${table.lines.map((l) => `<p>${esc(l)}</p>`).join("")}</div>
<table class="nqp-list"><thead><tr>${table.headers.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead>
<tbody>${table.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>
<p class="count">${esc(table.count)}</p>
</td></tr></tbody></table>
</body></html>`;
  printDocument(html);
}
