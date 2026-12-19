"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/app-shell/modal";
import { FormError } from "@/components/app-shell/form-parts";
import { sendInvitations } from "@/lib/people/actions";

/** How many go in each call: the server takes ten at most. */
const CHUNK = 10;

/**
 * "Send to all shown" (Irene, 19/12/2026): the invitation to everybody the list shows (after its filters and search)
 * who has not been invited yet. Nobody who is already invited gets a second email from here (that is "Resend
 * invitation", one by one). It asks first, because an email goes to each person at once. If Supabase says "too many
 * emails" it stops: the ones left stay "Not invited", and the button counts them for later.
 */
export function SendAll({
  ids,
  names,
  onDone,
}: {
  /** The people shown who are not invited yet. */
  ids: string[];
  /** Email of each person (id -> email), to name the ones that failed. */
  names: Record<string, string>;
  onDone: (message: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  if (ids.length === 0 && !open) return null;

  async function send() {
    setError(null);
    setSending(true);
    setProgress(0);
    let sent = 0;
    const failed: string[] = [];
    let stopped = false;
    for (let i = 0; i < ids.length && !stopped; i += CHUNK) {
      const result = await sendInvitations(ids.slice(i, i + CHUNK));
      if ("error" in result) {
        setError(result.error);
        setSending(false);
        return;
      }
      sent += result.sent;
      failed.push(...result.failed.map((f) => `${names[f.id] ?? "A person"} (${f.error})`));
      stopped = result.stopped !== null;
      setProgress(Math.min(i + CHUNK, ids.length));
    }
    setSending(false);
    setOpen(false);
    const left = ids.length - sent - failed.length;
    const parts = [sent === 1 ? "1 invitation sent." : `${sent} invitations sent.`];
    if (stopped) parts.push(`Supabase says too many emails were sent in a short time: ${left} still "Not invited". Wait a while and send them again.`);
    if (failed.length) parts.push(`Not sent: ${failed.join("; ")}.`);
    onDone(parts.join(" "));
  }

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <Send className="size-4" strokeWidth={1.75} />
        {`Send to all shown (${ids.length})`}
      </Button>
      <Modal open={open} onClose={() => !sending && setOpen(false)} title="Send invitations">
        <div className="space-y-4">
          <p className="text-sm text-nq-ink2">
            {ids.length === 1 ? "1 person" : `${ids.length} people`} shown {ids.length === 1 ? "has" : "have"} not been
            invited yet. Each one gets the invitation email now. Roles and authorizations are already as you set them.
            People already invited are not written to again.
          </p>
          <FormError message={error} />
          <div className="flex items-center justify-end gap-2">
            {sending && (
              <span className="mr-auto text-xs text-nq-ink3">
                Sending... {progress} of {ids.length}
              </span>
            )}
            <Button type="button" variant="outline" disabled={sending} onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="button" disabled={sending} onClick={send}>
              {sending ? "Sending..." : ids.length === 1 ? "Send 1 invitation" : `Send ${ids.length} invitations`}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
