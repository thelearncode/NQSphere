// Server only. Sends one email through Resend's HTTP API (https://resend.com), with no extra dependency.
// Configuration is read from the environment, never from the database:
//   RESEND_API_KEY  the API key (only in .env.local / the host's secrets: never in the chat, never committed)
//   EMAIL_FROM      e.g.  NQSphere <noreply@mail.thelearncode.com>
// Nothing is simulated: without both variables the send FAILS with a message that says so.

export type SendEmailInput = {
  to: string
  subject: string
  html: string
  text: string
  replyTo?: string | null
  // Same key = same email: Resend does not send a second copy if the call is repeated (e.g. a retry after a timeout).
  idempotencyKey?: string
  // Files attached (Irene, 04/11/2026; the PDF of an invoice). Resend takes the content in base64; the total of the email (text, html and attachments) cannot pass 40 MB.
  attachments?: { filename: string; contentBase64: string }[]
}

export type SendEmailResult = { ok: true; id: string | null } | { ok: false; error: string }

const ENDPOINT = 'https://api.resend.com/emails'
const TIMEOUT_MS = 15000

export function emailConfigurationProblem(): string | null {
  if (!process.env.RESEND_API_KEY?.trim()) return 'Email is not configured: RESEND_API_KEY is missing.'
  if (!process.env.EMAIL_FROM?.trim()) return 'Email is not configured: EMAIL_FROM is missing.'
  return null
}

export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  const problem = emailConfigurationProblem()
  if (problem) return { ok: false, error: problem }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY!.trim()}`,
        'Content-Type': 'application/json',
        ...(input.idempotencyKey ? { 'Idempotency-Key': input.idempotencyKey } : {}),
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM!.trim(),
        to: [input.to],
        subject: input.subject,
        html: input.html,
        text: input.text,
        ...(input.replyTo ? { reply_to: input.replyTo } : {}),
        ...(input.attachments?.length ? { attachments: input.attachments.map((a) => ({ filename: a.filename, content: a.contentBase64 })) } : {}),
      }),
      signal: controller.signal,
    })
    const body = (await response.json().catch(() => null)) as { id?: unknown; message?: unknown; name?: unknown } | null
    if (!response.ok) {
      const detail = typeof body?.message === 'string' && body.message.trim() !== '' ? body.message : `HTTP ${response.status}`
      return { ok: false, error: `The email provider refused the email: ${detail}` }
    }
    return { ok: true, id: typeof body?.id === 'string' ? body.id : null }
  } catch (e) {
    const aborted = e instanceof Error && e.name === 'AbortError'
    return { ok: false, error: aborted ? 'The email provider did not answer in time.' : 'Could not reach the email provider.' }
  } finally {
    clearTimeout(timer)
  }
}
