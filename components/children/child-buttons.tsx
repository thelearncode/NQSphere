import Link from "next/link";
import {
  Clock, Flame, Gavel, HeartPulse, IdCard, ClipboardList, Pill as PillIcon, Puzzle, ShieldCheck, Smile, Cross, type LucideIcon,
} from "lucide-react";
import { buttonsFor, type ChildButton } from "@/lib/children/buttons";
import type { ChildAccess } from "@/lib/children/types";
import { cn } from "@/lib/utils";

const ICONS: Record<ChildButton["icon"], LucideIcon> = {
  "id-card": IdCard,
  smile: Smile,
  "heart-pulse": HeartPulse,
  puzzle: Puzzle,
  "clipboard-list": ClipboardList,
  gavel: Gavel,
  pill: PillIcon,
  clock: Clock,
  "shield-check": ShieldCheck,
  flame: Flame,
  "first-aid": Cross,
};

/**
 * The buttons of a child under its name (lib/children/buttons.ts), on every page of the child. A menu not built yet
 * shows with a dashed border and "Not built yet".
 */
export function ChildButtons({
  childId,
  firstName,
  access,
  current,
}: {
  childId: string;
  firstName: string;
  access: ChildAccess;
  /** The key of the page that is open. */
  current: string;
}) {
  return (
    <nav className="mb-6 flex flex-wrap gap-1.5">
      {buttonsFor(access).map((b) => {
        const Icon = ICONS[b.icon];
        const label = b.key === "file" ? `${firstName}'s file` : b.label;
        const cls = "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px]";
        if (!b.href) {
          return (
            <span key={b.key} title="Not built yet" className={cn(cls, "border-dashed border-nq-line text-nq-ink3")}>
              <Icon className="size-4" strokeWidth={1.75} />
              {label}
            </span>
          );
        }
        return (
          <Link
            key={b.key}
            href={b.href(childId)}
            aria-current={b.key === current ? "page" : undefined}
            className={cn(
              cls,
              b.key === current
                ? "border-nq-acc bg-nq-accbg font-medium text-nq-acc"
                : "border-nq-line bg-white text-nq-ink2 hover:bg-nq-page",
            )}
          >
            <Icon className="size-4" strokeWidth={1.75} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
