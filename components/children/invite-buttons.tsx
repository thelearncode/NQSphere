"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { inviteContact, resendContactInvitation } from "@/lib/children/actions";

/** "Invite to the app" (role PARENT) or, if invited and not accepted, "Resend invitation". */
export function InviteContactButton({ contactId, invited }: { contactId: string; invited: boolean }) {
  const { pending, error, run } = useAction();
  const [sent, setSent] = useState<string | null>(null);
  if (sent) return <p className="text-sm text-nq-ok">{sent}</p>;
  return (
    <div className="space-y-2">
      <Button
        variant={invited ? "outline" : "default"}
        disabled={pending}
        onClick={() => run(() => (invited ? resendContactInvitation(contactId) : inviteContact(contactId)), setSent)}
      >
        <Send className="size-4" strokeWidth={1.75} />
        {pending ? "Sending..." : invited ? "Resend invitation" : "Invite to the app"}
      </Button>
      <FormError message={error} />
    </div>
  );
}
