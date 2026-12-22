import Link from "next/link";
import { CircleCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { MENU_ICONS } from "@/components/app-shell/icons";
import type { TodoRow } from "@/lib/todo/types";

// The rows of To do, as in the mockup koolanga-educator-home-full.html: a red or orange dot, what to do, of whom, the
// menu it comes from, and one button. Used by the card of Home and by the /todo page.

export function TodoRows({ rows }: { rows: TodoRow[] }) {
  if (rows.length === 0) {
    return (
      <div className="py-[18px] text-center text-nq-ink2">
        <CircleCheck className="mx-auto size-6 text-nq-ok" strokeWidth={1.75} />
        <p className="mt-1.5">You&apos;re all caught up</p>
      </div>
    );
  }
  return (
    <div>
      {rows.map((r) => {
        const Icon = MENU_ICONS[r.entryIcon];
        return (
          <div key={r.id} className="flex gap-3 border-t border-nq-line py-3 first:border-t-0 first:pt-1">
            <span
              className={cn("mt-[7px] size-2 shrink-0 rounded-full", r.urgency === "red" ? "bg-nq-badfill" : r.urgency === "orange" ? "bg-nq-warnfill" : "bg-nq-line2")}
              aria-label={r.urgency === "red" ? "Urgent" : r.urgency === "orange" ? "Soon" : "For your information"}
            />
            <div className="min-w-0 flex-1">
              <p className="font-medium">{r.title}</p>
              <p className="text-[13px] text-nq-ink3">{r.detail}</p>
              <span className="mt-[3px] inline-flex items-center gap-[3px] text-[11px] text-nq-ink3">
                <Icon className="size-[13px]" strokeWidth={1.75} />
                {r.entryLabel}
              </span>
            </div>
            <Link
              href={r.href}
              className="self-center whitespace-nowrap rounded-lg border border-nq-line2 bg-white px-3.5 py-[7px] text-[13px] hover:bg-nq-hover"
            >
              {r.action}
            </Link>
          </div>
        );
      })}
    </div>
  );
}

/** "The To do of X could not be read": the rest of the list is shown. */
export function TodoFailed({ failed }: { failed: string[] }) {
  if (failed.length === 0) return null;
  return (
    <p className="mt-2 text-xs text-nq-bad">
      Could not read the To do of {failed.join(", ")}. Try again later.
    </p>
  );
}
