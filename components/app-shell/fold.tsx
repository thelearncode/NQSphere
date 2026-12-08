"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

// Blocks that fold. One piece for every screen (Irene, 07/12/2026: the plan grew many folding blocks, each written apart).
// The content is hidden, not removed, so what is being typed in it is not lost when it is folded.
//   - Fold: title with an arrow, a line with what is inside, and the content: for a simple block.
//   - FoldToggle + FoldBody: the same arrow and the same hiding for a block whose header has more in it (a goal, a check-in,
//     a round): the screen keeps its own header and takes the state from useFold.
// A block with `rememberAs` stays as the person left it (Irene, 08/12/2026: "debería guardar la última configuración"). It is
// kept in the browser (localStorage): the same device and browser, not another one. A block never touched follows its default.

const STORE = "nq-fold:";
const noop = () => () => {};

function readStored(key: string): string | null {
  try {
    return window.localStorage.getItem(STORE + key);
  } catch {
    return null;
  }
}

/** Open or folded, remembered under `rememberAs` (a key that names the block and its record). Without it, only while on screen. */
export function useFold(rememberAs: string | undefined, defaultOpen: boolean): [boolean, (open: boolean) => void] {
  // The server does not know what is stored: it draws the default, and the browser corrects it right after.
  const stored = useSyncExternalStore(
    noop,
    () => (rememberAs ? readStored(rememberAs) : null),
    () => null,
  );
  const [chosen, setChosen] = useState<boolean | null>(null);
  const open = chosen ?? (stored === "1" ? true : stored === "0" ? false : defaultOpen);
  const setOpen = useCallback(
    (next: boolean) => {
      setChosen(next);
      if (!rememberAs) return;
      try {
        window.localStorage.setItem(STORE + rememberAs, next ? "1" : "0");
      } catch {
        // Without localStorage the block works the same; it is only not remembered.
      }
    },
    [rememberAs],
  );
  return [open, setOpen];
}

/** The button with the arrow. With no children it is only the arrow (give it a `label`). */
export function FoldToggle({
  open,
  onToggle,
  label,
  className,
  children,
}: {
  open: boolean;
  onToggle: () => void;
  label?: string;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-label={label}
      onClick={onToggle}
      className={cn("flex items-center gap-1.5 text-left", className)}
    >
      <ChevronDown className={cn("size-4 shrink-0 transition-transform", !open && "-rotate-90")} strokeWidth={1.75} />
      {children}
    </button>
  );
}

/** What folds: hidden, not removed. */
export function FoldBody({
  open,
  className,
  children,
}: {
  open: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className} hidden={!open}>
      {children}
    </div>
  );
}

export function Fold({
  title,
  summary,
  hint,
  defaultOpen = false,
  rememberAs,
  small = false,
  className,
  children,
}: {
  title: React.ReactNode;
  /** What is inside, next to the title (it stays when open: it is also the count). */
  summary?: React.ReactNode;
  /** A line under the title that is always there. */
  hint?: React.ReactNode;
  defaultOpen?: boolean;
  /** To stay as it was left (see useFold). Not for the blocks of a form that should start folded every time. */
  rememberAs?: string;
  /** A secondary block: smaller and grey. */
  small?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useFold(rememberAs, defaultOpen);
  return (
    <div className={className}>
      <FoldToggle
        open={open}
        onToggle={() => setOpen(!open)}
        className={cn("w-full flex-wrap", small && "text-[13px] text-nq-ink2 hover:text-nq-ink")}
      >
        <span className="font-medium">{title}</span>
        {summary && <span className={cn("text-[13px]", small ? "text-nq-ink3" : "text-nq-ink2")}>· {summary}</span>}
      </FoldToggle>
      {hint && <p className="ml-5 text-[13px] text-nq-ink2">{hint}</p>}
      <FoldBody open={open} className="mt-3">
        {children}
      </FoldBody>
    </div>
  );
}
