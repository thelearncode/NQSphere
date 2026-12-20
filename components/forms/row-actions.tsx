import Link from "next/link";
import { Archive, Eye, Pencil } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// The actions every row of the Forms list has, in the same place and with the same look (Irene, 19/12/2026): Edit,
// Duplicate for a service (Platform) and Archive. A form that cannot do one shows it disabled, with the reason.

const BUTTON = buttonVariants({ variant: "outline", size: "sm" });
/** Archive and Duplicate are only an icon, so the row stays in one line (Irene, 20/12/2026). */
export const ICON_BUTTON = cn(BUTTON, "w-8 px-0");

/** The cell of the actions: one line, always. */
export const ACTIONS_CLASS = "inline-flex flex-nowrap items-center justify-end gap-2 whitespace-nowrap";

/**
 * "Edit" of a form: opens its designer. A service without its own copy cannot change the form, so it gets "View": the
 * form as it is used, with a note to ask NQSphere for a copy it can customise (Irene, 20/12/2026).
 */
export function EditFormLink({ href, label, viewOnly = false }: { href: string; label: string; viewOnly?: boolean }) {
  return (
    <Link href={href} aria-label={`${viewOnly ? "View" : "Edit"} ${label}`} className={BUTTON}>
      {viewOnly ? <Eye className="size-4" strokeWidth={1.75} /> : <Pencil className="size-4" strokeWidth={1.75} />}
      {viewOnly ? "View" : "Edit"}
    </Link>
  );
}

/** "Archive" shown disabled: the reason is what a hover (or a screen reader) says. */
export function ArchiveBlocked({ reason }: { reason: string }) {
  return (
    <span title={reason} className="inline-flex">
      <button type="button" disabled aria-label={`Archive: ${reason}`} className={cn(ICON_BUTTON, "opacity-50")}>
        <Archive className="size-4" strokeWidth={1.75} />
      </button>
    </span>
  );
}
