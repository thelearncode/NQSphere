// Shared Files (Knowledge Base; docs/base-knowledge-base.md, "NQSphere: Shared Files"). Shared by the page (server), the
// screens (client) and the actions.

export const SHARED_BUCKET = "shared-files";
export const MAX_SHARED_BYTES = 50 * 1024 * 1024;
export const GB = 1024 * 1024 * 1024;

export type SharedKind = "folder" | "file" | "link";

export type SharedItem = {
  id: string;
  /** null = at the top. */
  parentId: string | null;
  kind: SharedKind;
  name: string;
  size: number;
  mime: string | null;
  url: string | null;
  updatedAt: string;
  /** false: the same as the folder above (at the top: everyone in the service). Only told to who manages. */
  restricted: boolean;
  roles: string[];
  people: string[];
  /** Shared with this person by name, itself or a folder above it. */
  forMe: boolean;
  /** In "Quick links" of the simple view. */
  pinned: boolean;
  addedBy: string | null;
};

/** `manages`: has KNOWLEDGE_BASE.SHARED_FILES.MANAGE, so sees everything whatever "Who can see" says. */
export type SharedPerson = { id: string; name: string; roles: string[]; manages: boolean };
export type SharedRole = { code: string; name: string };
/** In bytes. */
export type SharedSpace = { used: number; total: number };

export type BinItem = {
  id: string;
  kind: SharedKind;
  name: string;
  location: string;
  deletedAt: string;
  deletedBy: string | null;
  size: number;
};

/** What can be uploaded (the same list as the bucket), by extension, with its name as Windows would say it. */
export const FILE_TYPES: Record<string, { mime: string; label: string }> = {
  pdf: { mime: "application/pdf", label: "PDF document" },
  doc: { mime: "application/msword", label: "Word document" },
  docx: { mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", label: "Word document" },
  xls: { mime: "application/vnd.ms-excel", label: "Excel worksheet" },
  xlsx: { mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", label: "Excel worksheet" },
  csv: { mime: "text/csv", label: "CSV file" },
  txt: { mime: "text/plain", label: "Text document" },
  ppt: { mime: "application/vnd.ms-powerpoint", label: "PowerPoint" },
  pptx: { mime: "application/vnd.openxmlformats-officedocument.presentationml.presentation", label: "PowerPoint" },
  jpg: { mime: "image/jpeg", label: "JPG image" },
  jpeg: { mime: "image/jpeg", label: "JPG image" },
  png: { mime: "image/png", label: "PNG image" },
  webp: { mime: "image/webp", label: "WebP image" },
  gif: { mime: "image/gif", label: "GIF image" },
  mp4: { mime: "video/mp4", label: "MP4 video" },
  mov: { mime: "video/quicktime", label: "MOV video" },
  webm: { mime: "video/webm", label: "WebM video" },
};

export const FILE_ACCEPT = Object.keys(FILE_TYPES)
  .map((e) => `.${e}`)
  .join(",");

export const extensionOf = (name: string) => (/\.([A-Za-z0-9]{1,8})$/.exec(name)?.[1] ?? "").toLowerCase();

export function typeLabel(item: Pick<SharedItem, "kind" | "name">): string {
  if (item.kind === "folder") return "File folder";
  if (item.kind === "link") return "Internet shortcut";
  const ext = extensionOf(item.name);
  return FILE_TYPES[ext]?.label ?? (ext ? `${ext.toUpperCase()} file` : "File");
}

export function formatSize(bytes: number): string {
  if (bytes >= GB) return `${(bytes / GB).toFixed(1)} GB`;
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

// ---- The tree. Every function takes the list of what the person sees. ----

export const childrenOf = (items: SharedItem[], parentId: string | null) =>
  items
    .filter((i) => i.parentId === parentId)
    .sort((a, b) => Number(b.kind === "folder") - Number(a.kind === "folder") || a.name.localeCompare(b.name, undefined, { numeric: true }));

/** The folders above an item, from the top, and the item itself. */
export function chainOf(items: SharedItem[], id: string | null): SharedItem[] {
  const byId = new Map(items.map((i) => [i.id, i]));
  const chain: SharedItem[] = [];
  for (let x = id ? byId.get(id) : undefined; x && chain.length < 50; x = x.parentId ? byId.get(x.parentId) : undefined) chain.unshift(x);
  return chain;
}

/** Everything inside a folder, at any depth. */
export function insideOf(items: SharedItem[], id: string): SharedItem[] {
  const out: SharedItem[] = [];
  let ids = [id];
  while (ids.length) {
    const next = items.filter((i) => i.parentId !== null && ids.includes(i.parentId));
    out.push(...next);
    ids = next.filter((i) => i.kind === "folder").map((i) => i.id);
  }
  return out;
}

export const sizeOf = (items: SharedItem[], item: SharedItem) =>
  item.kind === "folder" ? insideOf(items, item.id).reduce((sum, i) => sum + i.size, 0) : item.size;

/** "coo" finds "Coordinator visit": every word typed has to be somewhere in the name, whatever the case or accents. */
const plain = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
export function nameMatches(name: string, query: string) {
  const text = plain(name);
  return plain(query)
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => text.includes(word));
}
