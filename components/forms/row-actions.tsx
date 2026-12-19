import Link from "next/link";
import { Archive, Pencil } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// The actions every row of the Forms list has, in the same place and with the same look (Irene, 19/12/2026): Edit,
// Duplicate for a service (Platform) and Archive. A form that cannot do one shows it disabled, with the reason.

const BUTTON = buttonVariants({ variant: "outline", size: "sm" });

/** "Edit" of a form: opens its designer (or, in a service without its own copy, the form as it is used). */
export function EditFormLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} aria-label={`Edit ${label}`} className={BUTTON}>
      <Pencil className="size-4" strokeWidth={1.75} /> Edit
    </Link>
  );
}

/** "Archive" shown disabled: the reason is what a hover (or a screen reader) says. */
export function ArchiveBlocked({ reason }: { reason: string }) {
  return (
    <span title={reason} className="inline-flex">
      <button type="button" disabled aria-label={`Archive: ${reason}`} className={cn(BUTTON, "opacity-50")}>
        <Archive className="size-4" strokeWidth={1.75} /> Archive
      </button>
    </span>
  );
}
