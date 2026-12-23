"use client";

import { useSearchParams } from "next/navigation";
import type { SharedItem } from "@/lib/shared-files/types";

/** The folder on screen, kept in the address (?folder=): the browser's Back goes back one folder. */
export function useFolder(items: SharedItem[]) {
  const wanted = useSearchParams().get("folder");
  const folder = wanted && items.some((i) => i.id === wanted && i.kind === "folder") ? wanted : null;
  const go = (id: string | null) => {
    if (id !== folder) window.history.pushState(null, "", id ? `?folder=${id}` : window.location.pathname);
  };
  return [folder, go] as const;
}

const fileAddress = (id: string) => `/knowledge-base/shared-files/open/${id}`;

/** A file or a link, in a new tab. */
export function openItem(item: SharedItem) {
  const address = item.kind === "link" ? item.url : fileAddress(item.id);
  if (address) window.open(address, "_blank", "noopener,noreferrer");
}

export function downloadItem(item: SharedItem) {
  // A link that is clicked: the file is saved and the screen stays.
  const link = document.createElement("a");
  link.href = `${fileAddress(item.id)}?download=1`;
  link.click();
}
