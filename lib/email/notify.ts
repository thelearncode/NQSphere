import "server-only";
import { getCurrentUser } from "@/lib/auth/current-user";
import { emailLayout } from "@/lib/email/layout";
import { sendEmail } from "@/lib/email/resend";

// The short notice by email, the same for every module: a greeting, one line saying what happened and a link to it
// (Irene, 06/12/2026, "Piezas comunes"). Never anything sensitive: that stays behind the link.

export type Recipient = { email: string; name: string };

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
  // The email comes from the service of who does the action (Irene, 18/12/2026: "NQSphere es solo en el contacto con el admin");
  // a person of the platform, with no service, is the only one who sends it as NQSphere.
  const sender = (await getCurrentUser())?.service?.name ?? "NQSphere";
  let failed = 0;
  for (const r of to) {
    const first = r.name.trim().split(/\s+/)[0] || r.name;
    // The common look of the emails (Irene, 18/12/2026: "cámbialos"): the subject is the title, the link goes behind a button.
    const { html, text } = emailLayout({
      from: sender,
      title: notice.subject,
      paragraphs: [`Hi ${first},`, notice.line],
      button: { label: notice.button, href: link },
    });
    const email = { to: r.email, subject: notice.subject, text, html };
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
