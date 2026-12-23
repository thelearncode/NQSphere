"use client";

import { useState } from "react";
import { ArrowLeft, ChevronRight, Download, ExternalLink, FileSearch, Pin, Search, UserRound, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/app-shell/page-parts";
import { chainOf, childrenOf, formatSize, insideOf, nameMatches, type SharedItem } from "@/lib/shared-files/types";
import { ItemIcon } from "./file-icon";
import { downloadItem, openItem, useFolder } from "./use-shared";

// The simple view, for who does not manage (educators, assistants, parents; Irene, 23/12/2026): the middle is always the
// same (search, where you are, cards) and the shortcuts stay on the right. "View as" shows exactly this.

const nice = (item: SharedItem) => (item.kind === "file" ? item.name.replace(/\.[A-Za-z0-9]{1,8}$/, "") : item.name);

export function Reader({ items }: { items: SharedItem[] }) {
  const [folder, go] = useFolder(items);
  const [q, setQ] = useState("");
  const query = q.trim();
  const here = chainOf(items, folder);
  const inside = folder ? insideOf(items, folder) : items;
  const list = query ? inside.filter((i) => nameMatches(i.name, query)) : childrenOf(items, folder);
  const pinned = items.filter((i) => i.pinned);
  const mine = items.filter((i) => i.forMe && i.kind !== "folder");

  const meta = (item: SharedItem) => {
    if (query) return chainOf(items, item.id).slice(0, -1).map((x) => x.name).join(" › ") || "Shared Files";
    if (item.kind === "link") return "Link";
    if (item.kind === "file") return formatSize(item.size);
    const kids = childrenOf(items, item.id);
    const folders = kids.filter((k) => k.kind === "folder").length;
    const files = kids.length - folders;
    return [folders && `${folders} folder${folders > 1 ? "s" : ""}`, files && `${files} file${files > 1 ? "s" : ""}`].filter(Boolean).join(" · ") || "Empty";
  };
  const open = (item: SharedItem) => {
    if (item.kind === "folder") {
      setQ("");
      go(item.id);
    } else openItem(item);
  };
  const back = () => {
    if (query) setQ("");
    else go(here.at(-2)?.id ?? null);
  };

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_17rem]">
      <div>
        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 size-[18px] -translate-y-1/2 text-nq-ink3" strokeWidth={1.75} />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={here.length ? `Search in ${here.at(-1)!.name}…` : "Search files and folders…"}
            aria-label="Search files and folders"
            className="h-11 bg-white pl-10 text-[15px]"
          />
          {q && (
            <button type="button" onClick={() => setQ("")} aria-label="Clear the search" className="absolute right-3 top-1/2 -translate-y-1/2 text-nq-ink3">
              <X className="size-4" strokeWidth={1.75} />
            </button>
          )}
        </div>
        <div className="mb-3 flex flex-wrap items-center gap-1.5 text-sm">
          <Button variant="outline" size="sm" disabled={!folder && !query} onClick={back}>
            <ArrowLeft className="size-4" strokeWidth={1.75} />
            Back
          </Button>
          <button
            type="button"
            className="ml-1 hover:underline"
            onClick={() => {
              setQ("");
              go(null);
            }}
          >
            Shared Files
          </button>
          {here.map((x) => (
            <span key={x.id} className="inline-flex items-center gap-1.5">
              <ChevronRight className="size-3.5 text-nq-ink3" strokeWidth={2} />
              <button type="button" className="hover:underline" onClick={() => open(x)}>
                {x.name}
              </button>
            </span>
          ))}
          {query && <span className="text-nq-ink3">· Search: “{query}”</span>}
        </div>

        {list.length === 0 ? (
          <Panel className="flex flex-col items-center gap-2 py-10 text-center">
            <FileSearch className="size-9 text-nq-ink3" strokeWidth={1.5} />
            <p className="font-medium">{query ? `Nothing found for “${query}”` : "Nothing here yet."}</p>
            {query && <p className="text-[13px] text-nq-ink3">Try a shorter word, or look in the folders. If a file is missing, ask your coordinator.</p>}
          </Panel>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {list.map((item) => (
              <div key={item.id} className="flex items-center gap-3 rounded-[14px] border border-nq-line bg-white p-3 hover:border-nq-line2 hover:bg-nq-page">
                <button type="button" onClick={() => open(item)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                  <ItemIcon item={item} size={item.kind === "folder" ? 40 : 34} />
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{nice(item)}</span>
                    <span className="block truncate text-xs text-nq-ink3">{meta(item)}</span>
                  </span>
                </button>
                {item.kind === "folder" ? (
                  <ChevronRight className="size-4 shrink-0 text-nq-ink3" strokeWidth={1.75} />
                ) : (
                  <button
                    type="button"
                    onClick={() => (item.kind === "link" ? openItem(item) : downloadItem(item))}
                    aria-label={item.kind === "link" ? "Open the link" : `Download ${item.name}`}
                    title={item.kind === "link" ? "Open the link" : "Download"}
                    className="shrink-0 rounded-md p-1.5 text-nq-ink3 hover:bg-nq-hover hover:text-nq-ink"
                  >
                    {item.kind === "link" ? <ExternalLink className="size-4" strokeWidth={1.75} /> : <Download className="size-4" strokeWidth={1.75} />}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-4">
        <Shortcuts title="Quick links" icon={<Pin className="size-4" strokeWidth={1.75} />} items={pinned} open={open} />
        <Shortcuts title="Just for you" icon={<UserRound className="size-4" strokeWidth={1.75} />} items={mine} open={open} />
      </div>
    </div>
  );
}

function Shortcuts({ title, icon, items, open }: { title: string; icon: React.ReactNode; items: SharedItem[]; open: (i: SharedItem) => void }) {
  if (!items.length) return null;
  return (
    <Panel className="px-3 py-3">
      <h2 className="mb-1.5 flex items-center gap-2 px-1.5 text-sm font-medium">
        {icon}
        {title}
      </h2>
      {items.map((item) => (
        <button key={item.id} type="button" onClick={() => open(item)} className="flex w-full items-center gap-2 rounded-md px-1.5 py-1.5 text-left text-sm hover:bg-nq-page">
          <ItemIcon item={item} size={20} />
          <span className="min-w-0 truncate">{nice(item)}</span>
        </button>
      ))}
    </Panel>
  );
}
