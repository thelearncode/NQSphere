"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormError } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { resolveEntry } from "@/lib/educator-log/actions";

/** Marks a note "To clarify" as clarified, writing the outcome right where it is read. */
export function ClarifyButton({ entryId }: { entryId: string }) {
  const [outcome, setOutcome] = useState("");
  const { pending, error, run } = useAction();
  return (
    <div className="mt-1.5 space-y-1.5">
      <div className="flex gap-2">
        <Input value={outcome} onChange={(e) => setOutcome(e.target.value)} placeholder="Outcome: what did she say?" maxLength={2000} disabled={pending} className="max-w-sm bg-white" />
        <Button type="button" size="sm" variant="outline" disabled={pending} onClick={() => run(() => resolveEntry(entryId, outcome))}>
          Mark clarified
        </Button>
      </div>
      <FormError message={error} />
    </div>
  );
}
