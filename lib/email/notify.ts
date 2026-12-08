import "server-only";
import { sendEmail } from "@/lib/email/resend";

// The short notice by email, the same for every module: a greeting, one line saying what happened and a link to it
// (Irene, 06/12/2026, "Piezas comunes"). Never anything sensitive: that stays behind the link.

export type Recipient = { email: string; name: string };

const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/+$/, "");

/**
 * Sends one email per person, one after another (the provider limits how many a second). A failed email never undoes
 * what was done: it is logged, and the number of failed ones comes back.
 */
export async function notifyPeople(
  to: Recipient[],
  notice: { subject: string; line: string; path: string; button: string },
): Promise<{ sent: number; failed: number }> {
  const link = `${siteUrl()}${notice.path}`;
  let failed = 0;
  for (const r of to) {
    const first = r.name.trim().split(/\s+/)[0] || r.name;
    const email = {
      to: r.email,
      subject: notice.subject,
      text: `Hi ${first},\n\n${notice.line}\n\n${notice.button}: ${link}\n\nNQSphere`,
      html:
        `<p>Hi ${escape(first)},</p><p>${escape(notice.line)}</p>` +
        `<p><a href="${escape(link)}">${escape(notice.button)}</a></p><p style="color:#888">NQSphere</p>`,
    };
    let result = await sendEmail(email);
    if (!result.ok && /rate|too many/i.test(result.error)) {
      await new Promise((resolve) => setTimeout(resolve, 1100));
      result = await sendEmail(email);
    }
    if (!result.ok) {
      failed++;
      console.error(`Email "${notice.subject}" to a person failed: ${result.error}`);
    }
  }
  return { sent: to.length - failed, failed };
}
