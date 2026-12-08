import "server-only";
import { sendEmail } from "@/lib/email/resend";

// The email to a parent (docs/base-growth-plan.md, point 5). What the coordinator wrote, then two sentences that always go
// and cannot be taken out (who sees the answers, and the link). It never carries the name of a child: the page of the link
// does not show it either. Each parent has their own link, valid for one answer.

const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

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
  const text = `${input.body}\n\n${sharing}\n\nAnswer here: ${link}\n\nNQSphere`;
  const paragraphs = input.body
    .split(/\n{2,}/)
    .map((p) => `<p>${escape(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
  const html =
    `${paragraphs}<p>${escape(sharing)}</p>` +
    `<p><a href="${escape(link)}" style="display:inline-block;padding:10px 18px;background:#2563eb;color:#fff;border-radius:8px;text-decoration:none">Give your feedback</a></p>` +
    `<p style="color:#888">If the button does not work, copy this link: ${escape(link)}</p><p style="color:#888">NQSphere</p>`;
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
