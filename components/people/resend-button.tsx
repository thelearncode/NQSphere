"use client";

import { useState } from "react";
import { useAction } from "@/components/app-shell/use-action";
import { resendInvitation } from "@/lib/people/actions";

/** "Resend invitation" for someone who has not opened the email yet. In the list of Users and on the file of a person. */
export function ResendButton({ userId }: { userId: string }) {
  const { pending, error, run } = useAction();
  const [sent, setSent] = useState(false);

  if (sent) return <span className="text-xs text-nq-ok">Sent</span>;
  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={pending}
        onClick={() => run(() => resendInvitation(userId), () => setSent(true))}
        className="whitespace-nowrap text-xs text-nq-acc hover:underline disabled:opacity-50"
      >
        {pending ? "Sending..." : "Resend invitation"}
      </button>
      {error && <span className="max-w-56 text-xs text-nq-bad">{error}</span>}
    </span>
  );
}
