"use client";

import { Archive, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { setArchived } from "@/lib/children/actions";

/**
 * Archive or Restore a child or an adult (Irene, 22/12/2026: "se deben poder archivar"): it only moves them between
 * Active and Archived of their list; nothing is deleted. The same button in the two lists and the two files.
 */
export function ArchiveButton({ kind, id, name, archived }: { kind: "child" | "contact"; id: string; name: string; archived: boolean }) {
  const { pending, error, run } = useAction();
  return (
    <span className="inline-flex flex-col items-end gap-1" onClick={(e) => e.stopPropagation()}>
      <Button
        size="sm"
        variant="outline"
        disabled={pending}
        onClick={() => {
          if (archived || window.confirm(`Archive ${name}? Nothing is deleted: you can restore them from Archived.`)) {
            run(() => setArchived(kind, id, !archived));
          }
        }}
      >
        {archived ? <RotateCcw strokeWidth={1.75} /> : <Archive strokeWidth={1.75} />}
        {archived ? "Restore" : "Archive"}
      </Button>
      <FormError message={error} />
    </span>
  );
}
