"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DoorOpen, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/app-shell/modal";
import { Field, FormError, Notice, textareaClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { deleteChild, sayLeaving } from "@/lib/children/actions";

/**
 * "Leo is leaving" (Irene, 05/12/2026): the last day and why. From her educator it goes to Approvals (her coordinator
 * or the Service Admin); from them it is applied at once (the last day goes in Cared for by).
 */
export function LeavingButton({
  childId,
  firstName,
  applies,
  today,
}: {
  childId: string;
  firstName: string;
  /** Applied at once (her coordinator or the Service Admin); otherwise sent for approval. */
  applies: boolean;
  today: string;
}) {
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [lastDay, setLastDay] = useState("");
  const [reason, setReason] = useState("");
  const { pending, error, run } = useAction();

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <DoorOpen className="size-4" strokeWidth={1.75} />
        {firstName} is leaving
      </Button>
      {notice && (
        <div className="fixed bottom-4 right-4 z-50 w-80">
          <Notice message={notice} onClose={() => setNotice(null)} />
        </div>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title={`${firstName} is leaving`}>
        <div className="space-y-3.5">
          <Field label="Last day" htmlFor="lv-day">
            <Input id="lv-day" type="date" min={today} value={lastDay} onChange={(e) => setLastDay(e.target.value)} className="w-44" />
          </Field>
          <Field label="Why" htmlFor="lv-why">
            <textarea id="lv-why" value={reason} onChange={(e) => setReason(e.target.value)} className={textareaClass} maxLength={500} />
          </Field>
          <p className="text-xs text-nq-ink3">
            {applies
              ? "The last day goes in Cared for by at once."
              : "It goes to your coordinator for approval. When it is approved, the last day goes in Cared for by."}
          </p>
          <FormError message={error} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)} disabled={pending}>
              Cancel
            </Button>
            <Button
              disabled={pending}
              onClick={() =>
                run(
                  () => sayLeaving(childId, lastDay, reason),
                  (m) => {
                    setOpen(false);
                    setNotice(m);
                  },
                )
              }
            >
              {pending ? "Sending..." : applies ? "Save" : "Send"}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}

/** Delete a child added by mistake (the Service Admin). A child that leaves is not deleted: it goes to Left. */
export function DeleteChildButton({ childId, name }: { childId: string; name: string }) {
  const router = useRouter();
  const { pending, error, run } = useAction();
  return (
    <div className="space-y-2">
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (
            window.confirm(
              `Delete ${name} for good, with the people's ticks, the form and Cared for by? Only for a child added by mistake: a child who leaves is not deleted. This can't be undone.`,
            )
          ) {
            run(() => deleteChild(childId), () => router.push("/master-data/children"));
          }
        }}
        className="inline-flex items-center gap-1.5 text-[13px] text-nq-bad hover:underline disabled:opacity-50"
      >
        <Trash2 className="size-3.5" strokeWidth={1.75} />
        {pending ? "Deleting..." : "Delete this child (a mistake)"}
      </button>
      <FormError message={error} />
    </div>
  );
}
