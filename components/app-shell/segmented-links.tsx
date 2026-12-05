"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

/**
 * The small selector in the row of the title that moves between the views of one menu (Board / Sent on the Noticeboard),
 * with the look of the one of Ideas. Each option is a page. Pieza común.
 */
export function SegmentedLinks({ options }: { options: { href: string; label: string; count?: number }[] }) {
  const pathname = usePathname();
  return (
    <span className="inline-flex gap-0.5 rounded-[9px] border border-nq-line2 bg-white p-0.5">
      {options.map((o) => {
        const on = pathname === o.href;
        return (
          <Link
            key={o.href}
            href={o.href}
            aria-current={on ? "page" : undefined}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-[7px] px-3.5 py-[5px] text-[13px]",
              on ? "bg-nq-ink text-white" : "text-nq-ink2 hover:bg-nq-page",
            )}
          >
            {o.label}
            {o.count !== undefined && o.count > 0 && <span className="text-[11px] opacity-75">{o.count}</span>}
          </Link>
        );
      })}
    </span>
  );
}
