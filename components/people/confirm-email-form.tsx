"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { confirmEmailChange } from "@/lib/people/email-actions";

/** The button of /auth/email-change: confirms the new email and says to log in with it. */
export function ConfirmEmailForm({ token }: { token: string }) {
  const { pending, error, run } = useAction();
  const [done, setDone] = useState<string | null>(null);

  if (done) {
    return (
      <div className="flex flex-col gap-4">
        <p className="rounded-lg bg-nq-okbg px-3 py-2 text-sm text-nq-ok" role="status">
          {done}
        </p>
        <Link href="/auth/login" className="text-sm underline underline-offset-4">
          Go to login
        </Link>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <FormError message={error} />
      <Button type="button" disabled={pending} onClick={() => run(() => confirmEmailChange(token), setDone)}>
        {pending ? "Confirming…" : "Confirm my new email"}
      </Button>
    </div>
  );
}
