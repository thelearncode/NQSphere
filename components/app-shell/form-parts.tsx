import { CheckCircle2, X } from "lucide-react";
import { cn } from "@/lib/utils";

// Small pieces of the forms of every screen. No hooks: they work in server and client components.

export const selectClass =
  "h-9 w-full rounded-md border border-input bg-white px-2.5 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-60";

export const textareaClass =
  "min-h-[72px] w-full rounded-md border border-input bg-white px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

/** A label above its field, with an optional hint under it. */
export function Field({
  label,
  htmlFor,
  hint,
  className,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={htmlFor} className="block text-[13px] text-nq-ink2">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs text-nq-ink3">{hint}</p>}
    </div>
  );
}

/** The red message of a form that could not be saved. */
export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p className="rounded-lg bg-nq-badbg px-3 py-2 text-sm text-nq-bad" role="alert">
      {message}
    </p>
  );
}

/** The green message after something worked, with a cross to close it. */
export function Notice({ message, onClose }: { message: string | null; onClose: () => void }) {
  if (!message) return null;
  return (
    <div className="mb-4 flex items-center gap-2 rounded-lg bg-nq-okbg px-3.5 py-2.5 text-sm text-nq-ok" role="status">
      <CheckCircle2 className="size-4 shrink-0" strokeWidth={1.75} />
      <span className="flex-1">{message}</span>
      <button type="button" onClick={onClose} aria-label="Dismiss" className="rounded p-0.5 hover:bg-white/60">
        <X className="size-4" strokeWidth={1.75} />
      </button>
    </div>
  );
}
