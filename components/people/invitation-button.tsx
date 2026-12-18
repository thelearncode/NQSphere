"use client";

import { useState } from "react";
import { useAction } from "@/components/app-shell/use-action";
import { sendInvitation } from "@/lib/people/actions";

/**
 * "Send invitation" for someone not invited yet, "Resend invitation" for someone who has not opened the email. In the
 * list of people and on the file of a person (Irene, 18/12/2026: the invitation goes from inside or from the list).
 */
export function InvitationButton({ userId, status }: { userId: string; status: "not_invited" | "invited" }) {
  const { pending, error, run } = useAction();
  const [sent, setSent] = useState(false);

  if (sent) return <span className="text-xs text-nq-ok">Sent</span>;
  const first = status === "not_invited";
  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={pending}
        onClick={() => run(() => sendInvitation(userId), () => setSent(true))}
        className="whitespace-nowrap text-xs text-nq-acc hover:underline disabled:opacity-50"
      >
        {pending ? "Sending..." : first ? "Send invitation" : "Resend invitation"}
      </button>
      {error && <span className="max-w-56 text-xs text-nq-bad">{error}</span>}
    </span>
  );
}
