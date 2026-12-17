import { formatDate, type DateFormat } from "@/lib/date-format";
import { answerText, isEmpty, sectionShows, visibleKeys } from "@/lib/forms/answers";
import { expiryOf, expiryState, localToday } from "@/lib/forms/dates";
import { cellText, rowIsEmpty, rowsOf } from "@/lib/forms/table";
import { RATING_OPTIONS, type AddressAnswer, type AnswerValue, type Answers, type FieldDef, type FileAnswer, type FormContent, type FormContext } from "@/lib/forms/types";

// The printed sheet of a form (Print / Download PDF): a document of its own, made for paper, not a copy of the screen
// (Irene, 04/12/2026: "la impresión es horrible, tiene que formatearse para un usuario"). Pure: builds the HTML; the
// sheet prints it from a hidden frame (components/forms/form-sheet.tsx).
//   - A header like a paper form: service, title, who it is about, when it was printed.
//   - Numbered sections, each question on its line: label on the left, answer on the right.
//   - Choices show every option with a box, ticked or not, as on paper. An empty answer leaves a line to write on.
//   - No header or footer of the browser (Irene, 23/11/2026, base-hojas-pdf.md): the page has no margin and an empty
//     row repeats at the top and the bottom of every page to make it.

export type PrintInput = {
  title: string;
  serviceName?: string;
  /** Lines under the title: [label, value]. */
  lines: [string, string][];
  content: FormContent;
  answers: Answers;
  /** path -> link to a photo (1 hour): photos go on paper as pictures. */
  links?: Record<string, string>;
  ctx: FormContext;
  dateFormat: DateFormat;
  timeZone: string;
  /** Instead of the questions, a table: a list on one page (Other Adults, docs/base-other-adults.md point 8). */
  table?: { headers: string[]; rows: string[][]; note?: string };
  /** Ratings to compare with: each rating question also says how it was at the start (the closing review of a Growth Plan). */
  compare?: Answers;
  /** Signatures drawn on the sheet (the Growth Plan: agreement and closing review): under the questions or the table. */
  signatures?: { title: string; name: string | null; when: string | null; image: string | null }[];
};

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Choices with few options show all of them with a box; with many, only what was chosen. */
const MAX_BOXES = 8;

function boxes(options: { key: string; label: string }[], chosen: string[]): string {
  return `<span class="nqp-boxes">${options
    .map((o) => {
      const on = chosen.includes(o.key);
      return `<span class="nqp-box${on ? " on" : ""}"><span class="nqp-tick">${on ? "&#10003;" : ""}</span>${esc(o.label)}</span>`;
    })
    .join("")}</span>`;
}

function answerHtml(
  field: FieldDef,
  value: AnswerValue | undefined,
  dateFormat: DateFormat,
  timeZone: string,
  links: Record<string, string>,
): string {
  switch (field.type) {
    case "agree":
      return boxes([{ key: "yes", label: "Agreed" }], value === "yes" ? ["yes"] : []);
    case "yes_no":
      return boxes(
        [
          { key: "yes", label: "Yes" },
          { key: "no", label: "No" },
        ],
        typeof value === "string" ? [value] : [],
      );
    case "rating":
      return boxes(RATING_OPTIONS, typeof value === "string" ? [value] : []);
    case "choice":
    case "choices": {
      const options = field.options ?? [];
      const chosen = Array.isArray(value) ? (value as string[]) : typeof value === "string" ? [value] : [];
      if (options.length <= MAX_BOXES) return boxes(options, chosen);
      break;
    }
    case "date":
      if (typeof value === "string" && value) {
        // A date that expires: when (if it is a time after it) and whether it has expired, in brackets.
        const expiry = expiryOf(field, value);
        const notes = expiry
          ? [
              field.expires?.after ? `expires ${formatDate(expiry, dateFormat, timeZone)}` : "",
              expiryState(expiry, localToday()).state === "expired" ? "expired" : "",
            ].filter(Boolean)
          : [];
        return esc(formatDate(value, dateFormat, timeZone) + (notes.length ? ` (${notes.join(", ")})` : ""));
      }
      break;
    case "address": {
      if (isEmpty(value)) break;
      const a = value as AddressAnswer;
      return `${esc(a.line1)}<br>${esc([a.suburb, a.state, a.postcode].filter(Boolean).join(" "))}`;
    }
    case "files":
      if (Array.isArray(value) && value.length) {
        return (value as FileAnswer[]).map((f) => `<span class="nqp-file">${esc(f.name)}</span>`).join("");
      }
      return `<span class="nqp-none">No file attached</span>`;
    case "table": {
      const t = field.table;
      const rows = rowsOf(value).filter((r) => t && !rowIsEmpty(t, r));
      if (!t || rows.length === 0) return `<span class="nqp-none">Nothing here</span>`;
      return `<table class="nqp-table"><thead><tr>${t.columns.map((c) => `<th>${esc(c.label)}</th>`).join("")}</tr></thead><tbody>${rows
        .map(
          (r) =>
            `<tr>${t.columns
              .map((c) => `<td>${esc(c.type === "date" && r[c.key] ? formatDate(r[c.key], dateFormat, timeZone) : cellText(c, r)).replace(/\n/g, "<br>")}</td>`)
              .join("")}</tr>`,
        )
        .join("")}</tbody></table>`;
    }
    case "photos":
      if (Array.isArray(value) && value.length) {
        return `<span class="nqp-photos">${(value as FileAnswer[])
          .map((f) =>
            links[f.path]
              ? `<img class="nqp-photo" src="${esc(links[f.path])}" alt="${esc(f.name)}">`
              : `<span class="nqp-file">${esc(f.name)}</span>`,
          )
          .join("")}</span>`;
      }
      return `<span class="nqp-none">No photo</span>`;
  }
  const text = answerText(field, value);
  if (!text) return `<span class="nqp-blank"></span>`;
  return esc(text).replace(/\n/g, "<br>");
}

/**
 * One printed document with one or more sheets (the professional details and the records of an educator, chosen in
 * her file: Irene, 04/12/2026). Each sheet starts on a new page and keeps its own header.
 */
export function printHtml(input: PrintInput | PrintInput[], documentTitle?: string): string {
  const sheets = Array.isArray(input) ? input : [input];
  const title = documentTitle ?? sheets[0]?.title ?? "Print";
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>${PRINT_CSS}</style></head><body>
${sheets
  .map(
    (p) => `<table class="nqp-page"><thead><tr><td><div class="nqp-margin"></div></td></tr></thead><tbody><tr><td class="nqp-content">
${sheetHtml(p)}
</td></tr></tbody><tfoot><tr><td><div class="nqp-margin"></div></td></tr></tfoot></table>`,
  )
  .join("\n")}
</body></html>`;
}

function tableHtml(t: NonNullable<PrintInput["table"]>): string {
  if (t.rows.length === 0) return `<p class="nqp-none">Nobody to list.</p>`;
  return `<table class="nqp-table"><thead><tr>${t.headers.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${t.rows
    .map((r) => `<tr>${r.map((c) => `<td>${esc(c).split(String.fromCharCode(10)).join("<br>")}</td>`).join("")}</tr>`)
    .join("")}</tbody></table>${t.note ? `<p class="nqp-note">${esc(t.note)}</p>` : ""}`;
}

function beforeHtml(field: FieldDef, compare: Answers | undefined): string {
  if (field.type !== "rating" || !compare) return "";
  const before = RATING_OPTIONS.find((o) => o.key === compare[field.key])?.label ?? "not rated";
  return `<span class="nqp-before">At the start: ${esc(before)}</span>`;
}

/** The drawn signatures, side by side: an empty box when not signed. Only PNG data URLs are drawn. */
function signaturesHtml(p: PrintInput): string {
  if (!p.signatures?.length) return "";
  return `<section class="nqp-signs">${p.signatures
    .map((s) => {
      const image = s.image?.startsWith("data:image/png;base64,") ? `<img class="nqp-sign" src="${esc(s.image)}" alt="Signature of ${esc(s.name ?? s.title)}">` : `<span class="nqp-sign nqp-sign-empty">Not signed</span>`;
      return `<div class="nqp-signbox"><p class="nqp-signtitle">${esc(s.title)}</p>${image}<p>${esc(s.name ?? "—")}${s.when ? ` · ${esc(s.when)}` : ""}</p></div>`;
    })
    .join("")}</section>`;
}

function sheetHtml(p: PrintInput): string {
  if (p.table) return headHtml(p) + tableHtml(p.table) + signaturesHtml(p);
  const shown = visibleKeys(p.content, p.answers, p.ctx);
  const sections = p.content.sections
    .filter((s) => sectionShows(s, p.ctx))
    .map((s) => ({ ...s, fields: s.fields.filter((f) => shown.has(f.key)) }))
    .filter((s) => s.fields.length > 0);

  const body = sections
    .map((s, i) => {
      const rows = s.fields
        .map((f) =>
          f.type === "info"
            ? `<tr class="nqp-row"><td colspan="2" class="nqp-info">${esc(f.label).replace(/\n/g, "<br>")}</td></tr>`
            : `<tr class="nqp-row"><th>${esc(f.label)}</th><td>${beforeHtml(f, p.compare)}${answerHtml(f, p.answers[f.key], p.dateFormat, p.timeZone, p.links ?? {})}</td></tr>`,
        )
        .join("");
      return `<section class="nqp-section"><h2 class="nqp-band"><span class="nqp-no">${i + 1}</span>${esc(s.title)}</h2><table class="nqp-rows">${rows}</table></section>`;
    })
    .join("");

  return `${headHtml(p)}
${body || `<p class="nqp-none">This form has no questions to print.</p>`}${signaturesHtml(p)}`;
}

function headHtml(p: PrintInput): string {
  const lines = p.lines
    .map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`)
    .join("");

  return `<header class="nqp-head">
${p.serviceName ? `<p class="nqp-service">${esc(p.serviceName)}</p>` : ""}
<h1>${esc(p.title)}</h1>
<dl class="nqp-lines">${lines}</dl>
</header>`;
}

// Its own styles: the printed sheet does not depend on the styles of the screen.
const PRINT_CSS = `
@page { size: A4; margin: 0; }
* { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
html, body { margin: 0; background: #fff; color: #1F1F1D; }
body { font-family: Inter, "Segoe UI", Arial, sans-serif; font-size: 9.5pt; line-height: 1.4; }
.nqp-page { width: 100%; border-collapse: collapse; }
.nqp-page + .nqp-page { break-before: page; page-break-before: always; }
.nqp-margin { height: 14mm; }
.nqp-content { padding: 0 16mm; vertical-align: top; }
.nqp-head { border-bottom: 1.5px solid #1F1F1D; padding-bottom: 8px; margin-bottom: 4px; }
.nqp-service { margin: 0 0 2px; font-size: 8pt; letter-spacing: .06em; text-transform: uppercase; color: #5F5E5A; }
.nqp-head h1 { margin: 0 0 6px; font-size: 17pt; font-weight: 500; letter-spacing: -.01em; }
.nqp-lines { margin: 0; display: flex; flex-wrap: wrap; gap: 2px 22px; font-size: 8.5pt; }
.nqp-lines div { display: flex; gap: 5px; }
.nqp-lines dt { color: #8A8984; }
.nqp-lines dd { margin: 0; }
.nqp-section { margin-top: 14px; }
.nqp-band { display: flex; align-items: center; gap: 8px; margin: 0 0 2px; padding: 5px 8px; background: #E6F1FB;
  color: #0F3D6B; font-size: 10pt; font-weight: 500; border-radius: 3px; break-after: avoid; page-break-after: avoid; }
.nqp-no { display: inline-flex; align-items: center; justify-content: center; width: 17px; height: 17px; border-radius: 50%;
  background: #185FA5; color: #fff; font-size: 8pt; }
.nqp-rows { width: 100%; border-collapse: collapse; }
.nqp-row { break-inside: avoid; page-break-inside: avoid; }
.nqp-row th, .nqp-row td { padding: 6px 4px; border-bottom: 0.75px solid #D6D4CC; vertical-align: top; text-align: left; }
.nqp-row th { width: 36%; padding-right: 14px; font-weight: 400; color: #5F5E5A; }
.nqp-row td { min-height: 18px; }
.nqp-before { display: block; margin-bottom: 2px; color: #5F5E5A; }
.nqp-info { color: #5F5E5A; font-style: italic; }
.nqp-blank { display: block; height: 13px; }
.nqp-none { color: #8A8984; }
.nqp-boxes { display: flex; flex-wrap: wrap; gap: 3px 16px; }
.nqp-box { display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; }
.nqp-tick { display: inline-flex; align-items: center; justify-content: center; width: 11px; height: 11px;
  border: 0.9px solid #5F5E5A; border-radius: 2px; font-size: 8.5pt; line-height: 1; }
.nqp-box.on .nqp-tick { border-color: #185FA5; color: #185FA5; font-weight: 600; }
.nqp-file { display: block; }
.nqp-photos { display: flex; flex-wrap: wrap; gap: 6px; }
.nqp-table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 8.5pt; }
.nqp-table th { text-align: left; font-weight: 500; color: #5F5E5A; border-bottom: 1.2px solid #1F1F1D; padding: 5px 4px; }
.nqp-table td { border-bottom: 0.75px solid #D6D4CC; padding: 5px 4px; vertical-align: top; }
.nqp-table tr { break-inside: avoid; page-break-inside: avoid; }
.nqp-note { margin-top: 10px; color: #5F5E5A; font-size: 8pt; }
.nqp-signs { display: flex; flex-wrap: wrap; gap: 8mm; margin-top: 16px; break-inside: avoid; page-break-inside: avoid; }
.nqp-signbox { min-width: 60mm; font-size: 8.5pt; }
.nqp-signbox p { margin: 2px 0; }
.nqp-signtitle { color: #5F5E5A; }
.nqp-sign { display: block; width: 60mm; height: 18mm; object-fit: contain; border: 0.75px solid #D6D4CC; border-radius: 3px; }
.nqp-sign-empty { display: flex; align-items: center; justify-content: center; color: #8A8984; }
.nqp-photo { width: 34mm; height: 34mm; object-fit: cover; border-radius: 3px; border: 0.75px solid #D6D4CC; }
`;
