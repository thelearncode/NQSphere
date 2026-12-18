// The look of an email of the app (Irene, 13/12/2026: the plain one was ugly). Tables and styles written on each
// element, which every mail program understands; no pictures, so nothing is blocked or stops loading later. The same
// content gives the plain text version. Pure: no server code, so it can be previewed.

export type EmailContent = {
  /** Small line on top: who it comes from (the service). */
  from: string;
  title: string;
  intro?: string;
  /** "When", "Where"…; one without a value is left out. */
  facts?: { label: string; value: string }[];
  paragraphs?: string[];
  button?: { label: string; href: string };
  /** Small grey line under everything. */
  note?: string;
};

const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const FONT = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif";
const INK = "#1F1F1D";
const INK2 = "#5F5E5A";
const INK3 = "#8A8984";

export function emailLayout(c: EmailContent): { html: string; text: string } {
  const facts = (c.facts ?? []).filter((f) => f.value);
  const p = (body: string, style = "") => `<p style="margin:0 0 14px;font-size:15px;line-height:1.55;color:${INK};${style}">${body}</p>`;
  const small = (body: string) => `<p style="margin:18px 0 0;font-size:13px;line-height:1.5;color:${INK3}">${body}</p>`;

  const factRows = facts
    .map(
      (f) =>
        `<tr><td style="padding:4px 16px 4px 0;font-size:13px;color:${INK3};vertical-align:top;white-space:nowrap">${escape(f.label)}</td>` +
        `<td style="padding:4px 0;font-size:14px;color:${INK};vertical-align:top">${escape(f.value)}</td></tr>`,
    )
    .join("");

  const inside = [
    `<h1 style="margin:0 0 14px;font-size:21px;line-height:1.3;font-weight:600;color:${INK}">${escape(c.title)}</h1>`,
    c.intro ? p(escape(c.intro), `color:${INK2}`) : "",
    factRows
      ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 18px;width:100%;background:#F6F6F3;border-radius:10px"><tr><td style="padding:10px 16px"><table role="presentation" cellpadding="0" cellspacing="0">${factRows}</table></td></tr></table>`
      : "",
    ...(c.paragraphs ?? []).map((t) => p(escape(t).replace(/\n/g, "<br>"))),
    c.button
      ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:6px 0 0"><tr><td style="background:#185FA5;border-radius:8px"><a href="${escape(c.button.href)}" style="display:inline-block;padding:12px 22px;font-size:15px;font-weight:600;color:#FFFFFF;text-decoration:none">${escape(c.button.label)}</a></td></tr></table>`
      : "",
    c.note ? small(escape(c.note)) : "",
    c.button ? small(`If the button does not work, copy this link:<br><a href="${escape(c.button.href)}" style="color:#185FA5;word-break:break-all">${escape(c.button.href)}</a>`) : "",
  ].join("");

  const html =
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F6F6F3;${FONT}"><tr><td align="center" style="padding:28px 12px">` +
    `<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;max-width:520px;text-align:left">` +
    `<tr><td style="padding:0 4px 10px;font-size:13px;font-weight:600;color:${INK2}">${escape(c.from)}</td></tr>` +
    `<tr><td style="background:#FFFFFF;border:1px solid #E7E6E1;border-radius:14px;padding:28px">${inside}</td></tr>` +
    `<tr><td style="padding:12px 4px 0;font-size:12px;color:${INK3}">Sent with NQSphere</td></tr>` +
    `</table></td></tr></table>`;

  const text = [
    c.title,
    c.intro,
    facts.map((f) => `${f.label}: ${f.value}`).join("\n"),
    ...(c.paragraphs ?? []),
    c.button ? `${c.button.label}: ${c.button.href}` : "",
    c.note,
    c.from === "NQSphere" ? "Sent with NQSphere" : `${c.from} · sent with NQSphere`,
  ]
    .filter(Boolean)
    .join("\n\n");

  return { html, text };
}
