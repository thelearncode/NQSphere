import { dayNumber, monthShort, weekTitle } from "@/lib/calendar/days";
import { printDocument } from "@/components/forms/print-document";
import { careDaysIn, dateOfDay, DAY_NAMES, type MenuPublished } from "@/lib/weekly-menu/model";

// Print to display (docs/base-weekly-menu.md, NQSphere 10/12/2026): the published menu on one A4 sheet in landscape,
// to put up at the home where the families see it (the National Regulations ask for the weekly menu to be displayed).
// No child's name or need: every family reads it. Straight to the print window of the browser (Save as PDF there).

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const CSS = `
@page { size: A4 landscape; margin: 12mm 14mm; }
* { -webkit-print-color-adjust: exact; print-color-adjust: exact; box-sizing: border-box; }
html, body { margin: 0; background: #fff; color: #1F1F1D; }
body { font-family: Inter, "Segoe UI", Arial, sans-serif; font-size: 9.5pt; line-height: 1.4; }
header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 1.5px solid #4F6B44; padding-bottom: 6px; }
.service { margin: 0 0 2px; font-size: 7.5pt; letter-spacing: .06em; text-transform: uppercase; color: #5F5E5A; }
h1 { margin: 0; font-size: 16pt; font-weight: 500; }
.week { text-align: right; font-size: 11pt; font-weight: 500; }
.week small { display: block; font-size: 8pt; font-weight: 400; color: #5F5E5A; }
.answers { display: flex; gap: 24px; margin: 8px 0 0; }
.answers p { margin: 0; white-space: pre-line; }
.answers span { display: block; font-size: 7.5pt; color: #5F5E5A; }
table { width: 100%; border-collapse: collapse; table-layout: fixed; margin-top: 10px; }
th { background: #DCE5D8; color: #4F6B44; font-weight: 500; text-align: left; padding: 6px 8px; border: .5px solid #C9D4C4; }
th small { display: block; font-weight: 400; }
td { border: .5px solid #D6D4CC; padding: 6px 8px; vertical-align: top; white-space: pre-line; }
td.meal { background: #FAFAF8; font-weight: 500; width: 110px; }
td.off { color: #8A8984; font-style: italic; }
`;

export function printMenu({
  menu,
  weekStart,
  serviceName,
  educatorName,
  publishedOn,
}: {
  menu: MenuPublished;
  weekStart: string;
  serviceName: string;
  educatorName: string;
  publishedOn: string;
}) {
  const days = menu.days.filter((d) => d <= 5 || careDaysIn(menu).includes(d));
  const head = days
    .map((d) => {
      const date = dateOfDay(weekStart, d);
      return `<th>${DAY_NAMES[d - 1]}<small>${dayNumber(date)} ${monthShort(date)}</small></th>`;
    })
    .join("");
  const rows = menu.meals
    .map((k) => {
      const cells = days
        .map((d) =>
          menu.noCare.includes(d)
            ? `<td class="off">No care</td>`
            : `<td>${esc(menu.cells[String(d)]?.[k] ?? "")}</td>`,
        )
        .join("");
      return `<tr><td class="meal">${esc(menu.labels[k] ?? k)}</td>${cells}</tr>`;
    })
    .join("");
  const answers = menu.weekView.length
    ? `<div class="answers">${menu.weekView.map((w) => `<p><span>${esc(w.label)}</span>${esc(w.text)}</p>`).join("")}</div>`
    : "";
  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Weekly Menu · ${esc(educatorName)}</title><style>${CSS}</style></head><body>
<header><div><p class="service">${esc(serviceName)}</p><h1>Weekly Menu · ${esc(educatorName)}</h1></div>
<div class="week">${esc(weekTitle(weekStart))}<small>Published ${esc(publishedOn)}</small></div></header>
${answers}
<table><thead><tr><th style="width:110px"></th>${head}</tr></thead><tbody>${rows}</tbody></table>
</body></html>`;
  printDocument(html);
}
