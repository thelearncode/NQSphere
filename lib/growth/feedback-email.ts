import "server-only";
import { getCurrentUser } from "@/lib/auth/current-user";
import { emailLayout } from "@/lib/email/layout";
import { sendEmail } from "@/lib/email/resend";

// The email to a parent (docs/base-growth-plan.md, point 5). What the coordinator wrote, then two sentences that always go
// and cannot be taken out (who sees the answers, and the link). It never carries the name of a child: the page of the link
// does not show it either. Each parent has their own link, valid for one answer.

export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/+$/, "");

/** The sentence every message carries: who sees the answers and the choice about the name. */
export const sharingSentence = (coordinator: string, educator: string) =>
  `Your answers come to ${coordinator} first and may be shared with ${educator}. You choose if ${educator} can also see your name.`;

export async function sendFamilyEmail(input: {
  to: string;
  subject: string;
  body: string;
  coordinator: string;
  educator: string;
  token: string;
  idempotencyKey: string;
  replyTo?: string | null;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const link = `${siteUrl()}/feedback/${input.token}`;
  const sharing = sharingSentence(input.coordinator, input.educator);
  // The common look of the emails (Irene, 18/12/2026): what the coordinator wrote, the sharing sentence, and the link behind a button.
  const { html, text } = emailLayout({
    from: (await getCurrentUser())?.service?.name ?? "NQSphere",
    title: input.subject,
    paragraphs: [...input.body.split(/\n{2,}/), sharing],
    button: { label: "Give your feedback", href: link },
  });
  const result = await sendEmail({
    to: input.to,
    subject: input.subject,
    html,
    text,
    replyTo: input.replyTo,
    idempotencyKey: input.idempotencyKey,
  });
  return result.ok ? { ok: true } : { ok: false, error: result.error };
}
