"use client";

import { useState } from "react";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/app-shell/modal";
import { Field, FormError, Notice } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { requestEmailChange } from "@/lib/people/email-actions";

/**
 * "Change email" for a person of the app (Irene, 19/12/2026: "es muy habitual que la gente cambie de email"). The same
 * button in The Team, Platform -> Users, Parents and My profile. The email is also the login, so it is not a loose field:
 * someone who has entered gets a link at the NEW address and the change counts when they open it; someone who never
 * entered changes at once (lib/people/email-actions.ts).
 */
export function ChangeEmail({
  target,
  current,
  entered,
  self = false,
}: {
  target: { userId: string } | { contactId: string };
  current: string;
  /** Has the person ever entered with this login? Only changes what the window says. */
  entered: boolean;
  /** The person changes their own email (My profile): the words are "your". */
  self?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const { pending, error, setError, run } = useAction();

  const close = () => {
    setOpen(false);
    setEmail("");
    setError(null);
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    run(
      () => requestEmailChange(target, email),
      (message) => {
        close();
        setNotice(message);
      },
    );
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1 text-xs text-nq-acc hover:underline"
      >
        <Mail className="size-3.5" strokeWidth={1.75} />
        Change email
      </button>
      {notice && (
        <div className="fixed bottom-5 left-1/2 z-50 w-[min(32rem,calc(100vw-2rem))] -translate-x-1/2 shadow-lg">
          <Notice message={notice} onClose={() => setNotice(null)} />
        </div>
      )}
      <Modal open={open} onClose={close} title={self ? "Change your email" : "Change email"}>
        <form onSubmit={submit} className="space-y-3.5 text-left">
          <p className="text-sm text-nq-ink2">
            {self ? "Your" : "Their"} email is {self ? "also" : "also"} the one used to log in. Now: <strong>{current}</strong>.
          </p>
          <Field
            label="New email"
            htmlFor="new-email"
            hint={
              entered
                ? `A link goes to the new address. The email changes when ${self ? "you" : "they"} open it; until then ${current} still works.`
                : "They have not logged in yet, so it changes now. If an invitation was sent, it goes again to the new address."
            }
          >
            <Input id="new-email" type="email" required autoFocus value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <FormError message={error} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={close} disabled={pending}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending || !email.trim()}>
              {pending ? "Sending…" : entered ? "Send confirmation link" : "Change email"}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
