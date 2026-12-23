"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  Download,
  Eye,
  FolderInput,
  FolderOpen,
  FolderPlus,
  Link2,
  LoaderCircle,
  Pencil,
  Pin,
  PinOff,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDate, type DateFormat } from "@/lib/date-format";
import { createClient } from "@/lib/supabase/client";
import { shrinkImage } from "@/lib/files/shrink-image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/app-shell/modal";
import { FormError, Notice } from "@/components/app-shell/form-parts";
import { Panel } from "@/components/app-shell/page-parts";
import { Segmented } from "@/components/app-shell/segmented";
import { SearchSelect } from "@/components/app-shell/search-select";
import { useAction } from "@/components/app-shell/use-action";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
import {
  addFolder,
  deleteForever,
  deleteItems,
  finishUpload,
  moveItems,
  openBin,
  renameItem,
  restoreItem,
  setPinned,
  startUpload,
  viewAs,
} from "@/lib/shared-files/actions";
import {
  chainOf,
  childrenOf,
  extensionOf,
  FILE_ACCEPT,
  FILE_TYPES,
  formatSize,
  insideOf,
  nameMatches,
  SHARED_BUCKET,
  sizeOf,
  typeLabel,
  type BinItem,
  type SharedItem,
  type SharedPerson,
  type SharedRole,
  type SharedSpace,
} from "@/lib/shared-files/types";
import { AccessDialog, Confirm, LinkDialog, MoveDialog } from "./dialogs";
import { ItemIcon } from "./file-icon";
import { Reader } from "./reader";
import { downloadItem, openItem, useFolder } from "./use-shared";

// The explorer of who manages Shared Files (the admin and whoever has the authorization), like the one of Windows
// (Irene, 23/12/2026; docs/base-knowledge-base.md): one click selects, two open, the right click shows the menu.

const DRAG = "application/x-nq-shared";

type Dialog = { type: "link" } | { type: "access"; id: string } | { type: "move"; ids: string[] } | { type: "delete"; ids: string[] } | { type: "viewas" };
type Going = { key: string; name: string; state: "up" | "done" | "error"; text?: string };

export function Explorer({
  items,
  people,
  roles,
  space,
  canBill,
  dateFormat,
  zone,
}: {
  items: SharedItem[];
  people: SharedPerson[];
  roles: SharedRole[];
  space: SharedSpace | null;
  canBill: boolean;
  dateFormat: DateFormat;
  zone: string;
}) {
  const [folder, goFolder] = useFolder(items);
  const [view, setView] = useState<"details" | "icons">("details");
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState<string | null>(null);
  const [uploads, setUploads] = useState<Going[]>([]);
  const [bin, setBin] = useState<BinItem[] | null>(null);
  const [inBin, setInBin] = useState(false);
  const [viewing, setViewing] = useState<{ person: SharedPerson; items: SharedItem[] } | null>(null);
  const [dragging, setDragging] = useState(false);
  const { pending, error, setError, run } = useAction();
  const file = useRef<HTMLInputElement>(null);

  // The view each person chose is kept in their browser.
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- read once, after the page is on screen (the server has no browser storage)
      if (window.localStorage.getItem("nq.shared.view") === "icons") setView("icons");
    } catch {}
  }, []);
  const chooseView = (v: "details" | "icons") => {
    setView(v);
    try {
      window.localStorage.setItem("nq.shared.view", v);
    } catch {}
  };

  const query = q.trim();
  const here = chainOf(items, folder);
  const list = query ? items.filter((i) => nameMatches(i.name, query)) : childrenOf(items, folder);
  // What is ticked and still on screen (after a change of folder or a delete, the rest is forgotten).
  const selected = list.filter((i) => picked.includes(i.id));
  const one = selected.length === 1 ? selected[0] : null;
  const ids = selected.map((i) => i.id);

  const go = (id: string | null) => {
    setQ("");
    setPicked([]);
    setRenaming(null);
    setInBin(false);
    goFolder(id);
  };
  const openIt = (item: SharedItem) => (item.kind === "folder" ? go(item.id) : openItem(item));
  const select = (id: string, e: React.MouseEvent) => {
    if (e.ctrlKey || e.metaKey) setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
    else if (e.shiftKey && picked.length) {
      const order = list.map((i) => i.id);
      const [a, b] = [order.indexOf(picked[picked.length - 1]), order.indexOf(id)].sort((x, y) => x - y);
      setPicked(order.slice(Math.max(a, 0), b + 1));
    } else setPicked([id]);
  };
  const done = (message?: string) => {
    setDialog(null);
    if (message) setNotice(message);
  };
  const change = (action: () => ReturnType<typeof deleteItems>) => {
    setNotice(null);
    run(action, (message) => {
      setDialog(null);
      setNotice(message);
    });
  };

  const newFolder = () => {
    let id: string | undefined;
    setQ("");
    run(
      async () => {
        const result = await addFolder(folder, "New folder");
        id = result.id;
        return result;
      },
      () => {
        if (!id) return;
        setPicked([id]);
        setRenaming(id);
      },
    );
  };
  const rename = (item: SharedItem, name: string) => {
    setRenaming(null);
    if (name.trim() && name.trim() !== item.name) change(() => renameItem(item.id, name.trim()));
  };
  const move = (moved: string[], target: string | null) => {
    const real = moved.filter((id) => id !== target && items.find((i) => i.id === id)?.parentId !== target);
    if (real.length) change(() => moveItems(real, target));
  };

  async function upload(files: File[], target: string | null) {
    setError(null);
    for (const original of files) {
      const key = crypto.randomUUID();
      const set = (state: Going["state"], text?: string) =>
        setUploads((u) => [...u.filter((x) => x.key !== key), { key, name: original.name, state, text }]);
      set("up");
      try {
        const small = await shrinkImage(original);
        const type = FILE_TYPES[extensionOf(small.name)];
        if (!type) {
          set("error", "This kind of file cannot be uploaded.");
          continue;
        }
        const start = await startUpload(small.name, small.size);
        if (start.error !== undefined) {
          set("error", start.error);
          continue;
        }
        const sent = await createClient()
          .storage.from(SHARED_BUCKET)
          .uploadToSignedUrl(start.path, start.token, new File([small], small.name, { type: type.mime }));
        if (sent.error) {
          set("error", sent.error.message);
          continue;
        }
        const added = await finishUpload(target, start.path, small.name);
        if (added.error !== undefined) set("error", added.error);
        else set("done", small.size < original.size ? `${formatSize(original.size)} → ${formatSize(small.size)}` : formatSize(small.size));
      } catch {
        set("error", "The upload stopped. Check the connection and try again.");
      }
    }
  }

  /** Where rows, cards and tree folders can be dropped, and files from the computer too. */
  const dropOn = (target: string | null) => ({
    onDragOver: (e: React.DragEvent) => {
      if (!e.dataTransfer.types.includes(DRAG) && !e.dataTransfer.types.includes("Files")) return;
      e.preventDefault();
      e.stopPropagation();
    },
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setDragging(false);
      if (e.dataTransfer.files.length) void upload([...e.dataTransfer.files], target);
      else {
        const moved = e.dataTransfer.getData(DRAG);
        if (moved) move(JSON.parse(moved) as string[], target);
      }
    },
  });

  /** What a row or a tile of an item listens to. */
  const handlers = (item: SharedItem) => ({
    onClick: (e: React.MouseEvent) => {
      e.stopPropagation();
      select(item.id, e);
    },
    onDoubleClick: () => openIt(item),
    onContextMenu: (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (!picked.includes(item.id)) setPicked([item.id]);
      setMenu({ x: e.clientX, y: e.clientY });
    },
    draggable: renaming !== item.id,
    onDragStart: (e: React.DragEvent) => e.dataTransfer.setData(DRAG, JSON.stringify(picked.includes(item.id) ? ids : [item.id])),
    ...(item.kind === "folder" ? dropOn(item.id) : {}),
  });

  // F2 renames, Del sends to the bin, Enter opens: only when nothing is being written and no window is open.
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(null);
      const typing = e.target instanceof HTMLElement && e.target.closest("input, textarea, select, dialog, button, a");
      if (typing || dialog || inBin || viewing) return;
      if (e.key === "F2" && one) setRenaming(one.id);
      else if (e.key === "Delete" && ids.length) setDialog({ type: "delete", ids });
      else if (e.key === "Enter" && one) openIt(one);
      else if (e.key === "Escape") setPicked([]);
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  });
  // The right-click menu closes with a click or a press anywhere else, or when the page moves.
  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(null);
    // On the way down: rows and tiles stop the click, so it would not get to the window.
    const outside = (e: PointerEvent) => {
      if (!(e.target instanceof Element && e.target.closest("[role=menu]"))) close();
    };
    window.addEventListener("pointerdown", outside, true);
    window.addEventListener("click", close);
    window.addEventListener("scroll", close, true);
    return () => {
      window.removeEventListener("pointerdown", outside, true);
      window.removeEventListener("click", close);
      window.removeEventListener("scroll", close, true);
    };
  }, [menu]);

  const loadBin = async () => {
    const result = await openBin();
    if (result.error !== undefined) {
      setInBin(false);
      setError(result.error);
    } else setBin(result.items);
  };

  if (viewing) {
    return (
      <>
        <div className="mb-4 flex flex-wrap items-center gap-2 rounded-lg bg-nq-accbg px-3.5 py-2.5 text-sm text-nq-acc">
          <Eye className="size-4" strokeWidth={1.75} />
          <span className="flex-1">
            <b>Viewing as {viewing.person.name}.</b> This is what they see. Nothing can be changed here.
          </span>
          <Button variant="outline" size="sm" onClick={() => setViewing(null)}>
            Exit
          </Button>
        </div>
        <Reader items={viewing.items} />
      </>
    );
  }

  const name = (item: SharedItem) => (
    <span className="flex items-center gap-2.5">
      <ItemIcon item={item} size={20} />
      {renaming === item.id ? (
        <RenameBox item={item} onDone={(value) => (value === null ? setRenaming(null) : rename(item, value))} />
      ) : (
        <span className="select-none">{item.name}</span>
      )}
      {item.pinned && <Pin className="size-3.5 text-nq-ink3" strokeWidth={1.75} aria-label="In Quick links" />}
    </span>
  );

  const whoCanSee = (item: SharedItem) => {
    if (!item.restricted) return item.parentId ? <span className="text-nq-ink3">Same as folder</span> : "Everyone";
    const names = item.people.map((id) => people.find((p) => p.id === id)?.name ?? "someone");
    const groups = item.roles.map((code) => roles.find((r) => r.code === code)?.name ?? code);
    if (!groups.length) return names.length ? `Only ${names.join(", ")}` : "Only who manages";
    return `${groups.join(", ")}${names.length ? ` +${names.length}` : ""}`;
  };
  const whoText = (item: SharedItem) => {
    const shown = whoCanSee(item);
    return typeof shown === "string" ? shown : "Same as folder";
  };

  const columns: ListColumn[] = [
    { key: "name", label: "Name" },
    ...(query ? [{ key: "where", label: "In folder" } as ListColumn] : []),
    { key: "date", label: "Date modified", type: "date" },
    { key: "type", label: "Type" },
    { key: "size", label: "Size", type: "number", align: "right" },
    { key: "who", label: "Who can see" },
  ];
  const rows: ListRow[] = list.map((item) => {
    const size = sizeOf(items, item);
    const day = new Intl.DateTimeFormat("en-CA", { timeZone: zone }).format(new Date(item.updatedAt));
    return {
      id: item.id,
      className: picked.includes(item.id) ? "bg-nq-accbg hover:bg-nq-accbg" : undefined,
      rowProps: handlers(item),
      cells: {
        name: { value: item.name, show: name(item) },
        where: { value: chainOf(items, item.id).slice(0, -1).map((x) => x.name).join(" › ") || "Shared Files" },
        date: { value: day, show: formatDate(day, dateFormat, zone) },
        type: { value: typeLabel(item) },
        size: { value: size, show: item.kind === "link" || (item.kind === "folder" && !size) ? "" : formatSize(size) },
        who: { value: whoText(item), show: whoCanSee(item) },
      },
    };
  });

  const tree = (parentId: string | null, depth: number): React.ReactNode =>
    childrenOf(items, parentId)
      .filter((f) => f.kind === "folder")
      .map((f) => {
        const kids = items.some((k) => k.parentId === f.id && k.kind === "folder");
        const unfolded = open.has(f.id) || here.some((x) => x.id === f.id);
        return (
          <div key={f.id}>
            <div
              className={cn("flex items-center gap-1 rounded-md pr-2 hover:bg-nq-hover", folder === f.id && !inBin && "bg-nq-accbg text-nq-acc")}
              style={{ paddingLeft: 4 + depth * 14 }}
              {...dropOn(f.id)}
            >
              <button
                type="button"
                className={cn("p-0.5 text-nq-ink3", !kids && "invisible")}
                aria-label={unfolded ? `Close ${f.name}` : `Open ${f.name}`}
                onClick={() => {
                  const next = new Set(open);
                  if (next.has(f.id)) next.delete(f.id);
                  else next.add(f.id);
                  setOpen(next);
                }}
              >
                {unfolded ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
              </button>
              <button type="button" className="flex min-w-0 flex-1 items-center gap-2 py-1 text-left" onClick={() => go(f.id)}>
                <ItemIcon item={f} size={16} />
                <span className="truncate">{f.name}</span>
              </button>
            </div>
            {kids && unfolded && tree(f.id, depth + 1)}
          </div>
        );
      });

  const used = space ? Math.min(100, (space.used / Math.max(space.total, 1)) * 100) : 0;
  const command = "h-9";

  return (
    <div
      onDragEnter={(e) => e.dataTransfer.types.includes("Files") && setDragging(true)}
      onDragOver={(e) => e.preventDefault()}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
      }}
    >
      <Notice message={notice} onClose={() => setNotice(null)} />
      {!dialog && <FormError message={error} />}

      {/* Search, view and what can be added */}
      <div className="mb-3 flex flex-wrap items-center gap-2.5">
        <div className="relative w-72">
          <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-nq-ink3" strokeWidth={1.75} />
          <Input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setInBin(false);
            }}
            placeholder="Search Shared Files"
            aria-label="Search Shared Files"
            className="bg-white pl-8"
          />
        </div>
        <Segmented
          options={[
            { key: "details", label: "Details" },
            { key: "icons", label: "Icons" },
          ]}
          value={view}
          onChange={chooseView}
        />
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <Button variant="outline" className={command} disabled={pending || inBin} onClick={newFolder}>
            <FolderPlus className="size-4" strokeWidth={1.75} />
            New folder
          </Button>
          <Button variant="outline" className={command} disabled={inBin} onClick={() => setDialog({ type: "link" })}>
            <Link2 className="size-4" strokeWidth={1.75} />
            Add link
          </Button>
          <Button className={command} disabled={inBin} onClick={() => file.current?.click()}>
            <Upload className="size-4" strokeWidth={1.75} />
            Upload
          </Button>
          <input
            ref={file}
            type="file"
            multiple
            accept={FILE_ACCEPT}
            className="hidden"
            onChange={(e) => {
              const chosen = [...(e.target.files ?? [])];
              e.target.value = "";
              if (chosen.length) void upload(chosen, folder);
            }}
          />
        </div>
      </div>

      {/* Where you are, and the space */}
      <div className="mb-3 flex flex-wrap items-center gap-1.5 text-sm">
        <Button variant="ghost" size="sm" aria-label="Back" title="Back" onClick={() => window.history.back()}>
          <ArrowLeft className="size-4" strokeWidth={1.75} />
        </Button>
        <Button variant="ghost" size="sm" aria-label="Up" title="Up" disabled={!folder || inBin} onClick={() => go(here.at(-2)?.id ?? null)}>
          <ArrowUp className="size-4" strokeWidth={1.75} />
        </Button>
        <button type="button" className="hover:underline" onClick={() => go(null)} {...dropOn(null)}>
          Shared Files
        </button>
        {!inBin &&
          here.map((x) => (
            <span key={x.id} className="inline-flex items-center gap-1.5">
              <ChevronRight className="size-3.5 text-nq-ink3" strokeWidth={2} />
              <button type="button" className="hover:underline" onClick={() => go(x.id)} {...dropOn(x.id)}>
                {x.name}
              </button>
            </span>
          ))}
        {inBin && <span className="text-nq-ink2">› Recycle Bin</span>}
        {query && <span className="text-nq-ink3">· Search: “{query}”</span>}
        {space && (
          <span className="ml-auto flex items-center gap-2 text-[13px] text-nq-ink2">
            <span className="h-2 w-28 overflow-hidden rounded-full bg-nq-line">
              <span
                className={cn("block h-full", used >= 90 ? "bg-nq-bad" : used >= 70 ? "bg-nq-warn" : "bg-nq-ok")}
                style={{ width: `${used}%` }}
              />
            </span>
            {space.used ? formatSize(space.used) : "0 KB"} of {formatSize(space.total)}
            {canBill && (
              <Link href="/billing" className="text-nq-acc hover:underline">
                Get more
              </Link>
            )}
          </span>
        )}
      </div>

      {/* What to do with what is ticked */}
      {!inBin && (
        <div className="mb-3 flex flex-wrap items-center gap-1 border-y border-nq-line py-1.5">
          <Command icon={FolderOpen} label="Open" disabled={!one} onClick={() => one && openIt(one)} />
          <Command icon={Download} label="Download" disabled={one?.kind !== "file"} onClick={() => one && downloadItem(one)} />
          <Command icon={Pencil} label="Rename" disabled={!one} onClick={() => one && setRenaming(one.id)} />
          <Command icon={FolderInput} label="Move to…" disabled={!ids.length} onClick={() => setDialog({ type: "move", ids })} />
          <Command icon={Users} label="Who can see" disabled={!one} onClick={() => one && setDialog({ type: "access", id: one.id })} />
          <Command
            icon={one?.pinned ? PinOff : Pin}
            label={one?.pinned ? "Unpin" : "Pin"}
            title="Quick links: the shortcuts everybody sees on the right"
            disabled={!one}
            onClick={() => one && change(() => setPinned(one.id, !one.pinned))}
          />
          <Command icon={Trash2} label="Delete" disabled={!ids.length} onClick={() => setDialog({ type: "delete", ids })} />
          <span className="ml-auto flex items-center gap-1">
            <Command
              icon={Trash2}
              label="Recycle Bin"
              onClick={() => {
                setQ("");
                setBin(null);
                setInBin(true);
                void loadBin();
              }}
            />
            <Command icon={Eye} label="View as…" onClick={() => setDialog({ type: "viewas" })} />
          </span>
        </div>
      )}

      {inBin ? (
        <Bin
          items={bin}
          dateFormat={dateFormat}
          zone={zone}
          onClose={() => setInBin(false)}
          onChanged={(message) => {
            setNotice(message);
            void loadBin();
          }}
        />
      ) : (
        <div className="grid items-start gap-4 md:grid-cols-[13rem_minmax(0,1fr)]">
          <Panel className="hidden px-2 py-2 text-sm md:block">
            <button
              type="button"
              className={cn("flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left font-medium hover:bg-nq-hover", !folder && "bg-nq-accbg text-nq-acc")}
              onClick={() => go(null)}
              {...dropOn(null)}
            >
              <ItemIcon item={{ kind: "folder", name: "" }} size={16} />
              Shared Files
            </button>
            {tree(null, 1)}
          </Panel>

          <div
            className={cn("min-h-40 min-w-0 rounded-[14px]", dragging && "outline-2 outline-dashed outline-nq-acc")}
            onClick={() => setPicked([])}
            onContextMenu={(e) => {
              e.preventDefault();
              setPicked([]);
              setMenu({ x: e.clientX, y: e.clientY });
            }}
            {...dropOn(folder)}
          >
            {view === "icons" ? (
              <Panel>
                {list.length === 0 ? (
                  <p className="py-6 text-center text-sm text-nq-ink3">{query ? "Nothing matches." : "This folder is empty."}</p>
                ) : (
                  <div className="grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-2">
                    {list.map((item) => (
                      <div
                        key={item.id}
                        {...handlers(item)}
                        className={cn("flex cursor-pointer flex-col items-center gap-1.5 rounded-lg p-2 text-center text-[13px] hover:bg-nq-page", picked.includes(item.id) && "bg-nq-accbg")}
                      >
                        <ItemIcon item={item} size={56} />
                        {renaming === item.id ? (
                          <RenameBox item={item} onDone={(value) => (value === null ? setRenaming(null) : rename(item, value))} />
                        ) : (
                          <span className="line-clamp-2 w-full select-none [overflow-wrap:anywhere]">{item.name}</span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </Panel>
            ) : (
              <DataList
                id="shared"
                columns={columns}
                rows={rows}
                search={false}
                noun={["item", "items"]}
                empty={query ? "Nothing matches." : "This folder is empty. Drag files here, or use Upload."}
              />
            )}
            <p className="mt-2 text-xs text-nq-ink3">
              {selected.length > 0 && `${selected.length} selected · `}Drag files from your computer to upload · Up to 50 MB each
            </p>
          </div>
        </div>
      )}

      {menu && (
        <div
          role="menu"
          className="fixed z-50 w-52 rounded-xl border border-nq-line2 bg-white p-1 text-sm shadow-[0_10px_30px_rgba(0,0,0,0.12)]"
          style={{ left: Math.min(menu.x, window.innerWidth - 220), top: Math.min(menu.y, window.innerHeight - 300) }}
        >
          {selected.length === 0 ? (
            <>
              <Item icon={FolderPlus} label="New folder" onClick={newFolder} />
              <Item icon={Upload} label="Upload" onClick={() => file.current?.click()} />
              <Item icon={Link2} label="Add link" onClick={() => setDialog({ type: "link" })} />
            </>
          ) : (
            <>
              {one && <Item icon={FolderOpen} label="Open" hint="Enter" onClick={() => openIt(one)} />}
              {one?.kind === "file" && <Item icon={Download} label="Download" onClick={() => downloadItem(one)} />}
              {one && <Item icon={Pencil} label="Rename" hint="F2" onClick={() => setRenaming(one.id)} />}
              <Item icon={FolderInput} label="Move to…" onClick={() => setDialog({ type: "move", ids })} />
              {one && <Item icon={Users} label="Who can see…" onClick={() => setDialog({ type: "access", id: one.id })} />}
              {one && <Item icon={one.pinned ? PinOff : Pin} label={one.pinned ? "Unpin" : "Pin to quick links"} onClick={() => change(() => setPinned(one.id, !one.pinned))} />}
              <Item icon={Trash2} label="Delete" hint="Del" onClick={() => setDialog({ type: "delete", ids })} />
            </>
          )}
        </div>
      )}

      {uploads.length > 0 && (
        <div className="fixed bottom-4 right-4 z-40 w-80 rounded-xl border border-nq-line2 bg-white p-3 text-[13px] shadow-[0_10px_30px_rgba(0,0,0,0.14)]">
          <div className="mb-1.5 flex items-center justify-between font-medium">
            <span>
              Uploading · {uploads.filter((u) => u.state === "done").length} of {uploads.length}
            </span>
            {!uploads.some((u) => u.state === "up") && (
              <button type="button" aria-label="Close" onClick={() => setUploads([])}>
                <X className="size-4" strokeWidth={1.75} />
              </button>
            )}
          </div>
          <div className="max-h-56 space-y-1.5 overflow-auto">
            {uploads.map((u) => (
              <div key={u.key} className="flex items-start gap-2">
                {u.state === "up" ? (
                  <LoaderCircle className="mt-0.5 size-4 shrink-0 animate-spin text-nq-acc" strokeWidth={2} />
                ) : u.state === "done" ? (
                  <CircleCheck className="mt-0.5 size-4 shrink-0 text-nq-ok" strokeWidth={2} />
                ) : (
                  <CircleAlert className="mt-0.5 size-4 shrink-0 text-nq-bad" strokeWidth={2} />
                )}
                <span className="min-w-0">
                  <span className="block truncate">{u.name}</span>
                  {u.text && <span className={cn("block text-xs", u.state === "error" ? "text-nq-bad" : "text-nq-ink3")}>{u.text}</span>}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <Modal open={dialog?.type === "link"} onClose={() => setDialog(null)} title="Add a link">
        <LinkDialog parentId={folder} onClose={done} />
      </Modal>
      {dialog?.type === "access" && items.some((i) => i.id === dialog.id) && (
        <Modal open onClose={() => setDialog(null)} title={`Who can see “${items.find((i) => i.id === dialog.id)!.name}”`}>
          <AccessDialog items={items} item={items.find((i) => i.id === dialog.id)!} people={people} roles={roles} onClose={done} />
        </Modal>
      )}
      <Modal open={dialog?.type === "move"} onClose={() => setDialog(null)} title="Move to…">
        {dialog?.type === "move" && <MoveDialog items={items} ids={dialog.ids} onClose={done} />}
      </Modal>
      <Modal open={dialog?.type === "viewas"} onClose={() => setDialog(null)} title="View as">
        <div className="min-h-56 space-y-2 text-sm">
          <p className="text-nq-ink2">See Shared Files exactly as one person of your service sees it.</p>
          <SearchSelect
            id="sf-viewas"
            placeholder="Type a name…"
            value=""
            options={people
              .filter((p) => !p.manages)
              .map((p) => ({ value: p.id, label: `${p.name} · ${roles.find((r) => p.roles.includes(r.code))?.name ?? ""}` }))}
            onChange={async (id) => {
              setDialog(null);
              const result = await viewAs(id);
              const person = people.find((p) => p.id === id);
              if (result.error !== undefined) setError(result.error);
              else if (person) setViewing({ person, items: result.items });
            }}
          />
        </div>
      </Modal>
      <Confirm
        open={dialog?.type === "delete"}
        title="Move to the Recycle Bin?"
        text={deleteText(items, dialog?.type === "delete" ? dialog.ids : [])}
        action="Move to Recycle Bin"
        pending={pending}
        error={error}
        onClose={() => setDialog(null)}
        onYes={() => dialog?.type === "delete" && change(() => deleteItems(dialog.ids))}
      />
    </div>
  );
}

function deleteText(items: SharedItem[], ids: string[]) {
  const chosen = items.filter((i) => ids.includes(i.id));
  const inside = chosen.flatMap((i) => (i.kind === "folder" ? insideOf(items, i.id) : [])).filter((i) => i.kind !== "folder").length;
  const what = chosen.length === 1 ? `“${chosen[0].name}”` : `${chosen.length} items`;
  return `${what}${inside ? `, with ${inside} file${inside > 1 ? "s" : ""} inside,` : ""} will be moved to the Recycle Bin. You can restore it for 30 days.`;
}

/** The name, ready to be changed: Enter or leaving the box keeps it, Esc leaves it as it was. */
function RenameBox({ item, onDone }: { item: SharedItem; onDone: (value: string | null) => void }) {
  const [value, setValue] = useState(item.name);
  const closed = useRef(false);
  const finish = (v: string | null) => {
    if (closed.current) return;
    closed.current = true;
    onDone(v);
  };
  return (
    <input
      autoFocus
      value={value}
      aria-label="New name"
      onFocus={(e) => e.target.setSelectionRange(0, item.kind === "file" && item.name.includes(".") ? item.name.lastIndexOf(".") : item.name.length)}
      onChange={(e) => setValue(e.target.value)}
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Enter") finish(value);
        else if (e.key === "Escape") finish(null);
      }}
      onBlur={() => finish(value)}
      className="h-7 w-full max-w-72 rounded-md border border-nq-acc bg-white px-1.5 text-sm outline-none"
    />
  );
}

function Command({
  icon: Icon,
  label,
  title,
  disabled,
  onClick,
}: {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  label: string;
  title?: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-[13px] text-nq-ink2 hover:bg-nq-hover hover:text-nq-ink disabled:opacity-35 disabled:hover:bg-transparent"
    >
      <Icon className="size-4" strokeWidth={1.75} />
      {label}
    </button>
  );
}

function Item({
  icon: Icon,
  label,
  hint,
  onClick,
}: {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  label: string;
  hint?: string;
  onClick: () => void;
}) {
  return (
    <button type="button" role="menuitem" onClick={onClick} className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left hover:bg-nq-hover">
      <Icon className="size-4 text-nq-ink2" strokeWidth={1.75} />
      <span className="flex-1">{label}</span>
      {hint && <span className="text-xs text-nq-ink3">{hint}</span>}
    </button>
  );
}

function Bin({
  items,
  dateFormat,
  zone,
  onClose,
  onChanged,
}: {
  items: BinItem[] | null;
  dateFormat: DateFormat;
  zone: string;
  onClose: () => void;
  onChanged: (message: string) => void;
}) {
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [asking, setAsking] = useState<string[] | null>(null);
  // When it was opened: the days left are counted from there.
  const [now] = useState(() => Date.now());
  const { pending, error, setError, run } = useAction();
  if (!items) return <p className="text-[13px] text-nq-ink3">Loading...</p>;

  const chosen = items.filter((i) => picked.has(i.id)).map((i) => i.id);
  const after = (message: string) => {
    setPicked(new Set());
    setAsking(null);
    onChanged(message);
  };
  const rows: ListRow[] = items.map((i) => {
    const day = new Intl.DateTimeFormat("en-CA", { timeZone: zone }).format(new Date(i.deletedAt));
    const left = Math.max(0, 30 - Math.floor((now - new Date(i.deletedAt).getTime()) / 86400000));
    return {
      id: i.id,
      cells: {
        name: {
          value: i.name,
          show: (
            <span className="flex items-center gap-2.5">
              <ItemIcon item={i} size={20} />
              {i.name}
            </span>
          ),
        },
        where: { value: i.location ? `Shared Files › ${i.location}` : "Shared Files" },
        by: { value: i.deletedBy ?? "" },
        date: { value: day, show: formatDate(day, dateFormat, zone) },
        left: { value: left, show: <span className={cn(left < 5 && "text-nq-warn")}>{left} days</span>, text: `${left}` },
        size: { value: i.size, show: i.size ? formatSize(i.size) : "" },
      },
    };
  });

  return (
    <div>
      {!asking && <FormError message={error} />}
      <DataList
        id="bin"
        columns={[
          { key: "name", label: "Name" },
          { key: "where", label: "Original location" },
          { key: "by", label: "Deleted by" },
          { key: "date", label: "Date deleted", type: "date" },
          { key: "left", label: "Days left", type: "number" },
          { key: "size", label: "Size", type: "number", align: "right" },
        ]}
        rows={rows}
        noun={["item", "items"]}
        empty="The Recycle Bin is empty."
        selection={{ selected: picked, onChange: setPicked }}
        actions={
          <>
            <Button
              variant="outline"
              disabled={pending || chosen.length !== 1}
              onClick={() => run(() => restoreItem(chosen[0]), after)}
            >
              <RotateCcw className="size-4" strokeWidth={1.75} />
              Restore
            </Button>
            <Button
              variant="outline"
              disabled={pending || !items.length}
              onClick={() => {
                setError(null);
                setAsking(chosen.length ? chosen : items.map((i) => i.id));
              }}
            >
              <Trash2 className="size-4" strokeWidth={1.75} />
              {chosen.length ? "Delete forever" : "Empty Recycle Bin"}
            </Button>
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
          </>
        }
      />
      <p className="mt-2 text-xs text-nq-ink3">What is here still uses space. It is deleted for good after 30 days.</p>
      <Confirm
        open={asking !== null}
        title="Delete for good?"
        text={`${asking?.length === 1 ? "This item" : `${asking?.length ?? 0} items`} will be deleted for good. This cannot be undone.`}
        action="Delete for good"
        pending={pending}
        error={error}
        onClose={() => setAsking(null)}
        onYes={() => asking && run(() => deleteForever(asking), after)}
      />
    </div>
  );
}
