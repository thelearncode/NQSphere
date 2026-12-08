"use client";

import { Button } from "@/components/ui/button";
import { FormError } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { takeIntoPlan } from "@/lib/growth/actions";

/** Under an answer of the self-assessment: makes a draft goal from it ("Add to my plan", or "Add as a goal" for an area). */
export function TakeButton({ planId, questionKey, label }: { planId: string; questionKey: string; label: string }) {
  const { pending, error, run } = useAction();
  return (
    <div className="mt-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={pending}
        onClick={() => run(() => takeIntoPlan(planId, questionKey))}
      >
        {pending ? "Adding..." : label}
      </Button>
      <FormError message={error} />
    </div>
  );
}
