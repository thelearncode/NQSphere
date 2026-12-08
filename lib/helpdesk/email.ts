import "server-only";
import { notifyPeople, type Recipient } from "@/lib/email/notify";

// The emails of the Helpdesk (docs/base-helpdesk.md): short, with a direct link to the ticket and never its text or
// its subject (they can speak about children). Helpdesk sends at once; who gets one is decided by the database
// (public.helpdesk_post, public.helpdesk_set_status, public.helpdesk_create).

export type { Recipient };

/** Sends one email per person: "line" says what happened, "path" is the ticket (/helpdesk/HD-0028). */
export async function notifyHelpdesk(to: unknown, subject: string, line: string, path: string): Promise<void> {
  const list = (Array.isArray(to) ? to : []).filter(
    (r): r is Recipient => typeof r?.email === "string" && r.email.includes("@") && typeof r?.name === "string",
  );
  if (list.length) await notifyPeople(list, { subject, line, path, button: "Open the ticket" });
}
