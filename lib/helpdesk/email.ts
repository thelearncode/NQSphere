import "server-only";
import { sendEmail } from "@/lib/email/resend";

// The emails of the Helpdesk (docs/base-helpdesk.md): short, with a direct link to the ticket and never its text or
// its subject (they can speak about children). The same shape the four menus of Communications will use (Irene,
// 06/12/2026, "Piezas comunes"). Helpdesk sends at once; who gets one is decided by the database (public.helpdesk_post,
// public.helpdesk_set_status, public.helpdesk_create). A failed email never undoes what was done: it is only logged.

export type Recipient = { email: string; name: string };

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/+$/, "");
}

/** Sends one email per person: "line" says what happened, "path" is the ticket (/helpdesk/HD-0028). */
export async function notifyHelpdesk(to: unknown, subject: string, line: string, path: string): Promise<void> {
  const list = (Array.isArray(to) ? to : []).filter(
    (r): r is Recipient => typeof r?.email === "string" && r.email.includes("@") && typeof r?.name === "string",
  );
  if (!list.length) return;
  const link = `${siteUrl()}${path}`;
  await Promise.all(
    list.map(async (r) => {
      const first = r.name.trim().split(/\s+/)[0] || r.name;
      const text = `Hi ${first},\n\n${line}\n\nOpen it: ${link}\n\nNQSphere`;
      const html =
        `<p>Hi ${escape(first)},</p><p>${escape(line)}</p>` +
        `<p><a href="${escape(link)}">Open the ticket</a></p><p style="color:#888">NQSphere</p>`;
      const result = await sendEmail({ to: r.email, subject, text, html });
      if (!result.ok) console.error(`Helpdesk email to ${r.email} failed: ${result.error}`);
    }),
  );
}
