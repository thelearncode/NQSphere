"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SEGMENTED_BOX, segmentedOption } from "@/components/app-shell/segmented";

/**
 * The same selector of views as Segmented, when each view is a page or a query of the address. `on` says which one is
 * open when the path is not enough (?view=archived). Pieza común (docs/base-diseno.md, Irene, 22/12/2026).
 */
export function SegmentedLinks({ options }: { options: { href: string; label: string; count?: number; on?: boolean }[] }) {
  const pathname = usePathname();
  return (
    <span className={SEGMENTED_BOX}>
      {options.map((o) => {
        const on = o.on ?? pathname === o.href;
        return (
          <Link key={o.href} href={o.href} aria-current={on ? "page" : undefined} className={segmentedOption(on)}>
            {o.label}
            {o.count !== undefined && ` (${o.count})`}
          </Link>
        );
      })}
    </span>
  );
}
