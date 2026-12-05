"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { listAddressOf } from "@/components/list/data-list";

const noop = () => () => {};

/**
 * The small link above the title of a detail page, back to its list. It goes back to the list as it was left (sorted,
 * filtered: the lists keep it in sessionStorage, docs/base-listas.md), as the browser's back arrow does.
 */
export function BackLink({ href, label }: { href: string; label: string }) {
  const search = useSyncExternalStore(noop, () => listAddressOf(href), () => "");
  return (
    <Link
      href={search ? `${href}?${search}` : href}
      className="mb-2 inline-flex items-center gap-1 text-[13px] text-nq-ink3 hover:text-nq-ink2"
    >
      <ChevronLeft className="size-4" strokeWidth={1.75} />
      {label}
    </Link>
  );
}
