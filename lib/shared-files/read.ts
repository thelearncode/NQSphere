import "server-only";
import { createClient } from "@/lib/supabase/server";
import { GB, type BinItem, type SharedItem, type SharedPerson, type SharedRole, type SharedSpace } from "./types";

// What Shared Files reads. The database decides what each person sees (public.shared_tree). null = not ready (its SQL
// has not been run) or the read failed; the error goes to the log.

type ItemRow = {
  id: string;
  parent_id: string | null;
  kind: SharedItem["kind"];
  name: string;
  size_bytes: number;
  mime: string | null;
  url: string | null;
  updated_at: string;
  restricted: boolean;
  roles: string[] | null;
  people: string[] | null;
  for_me: boolean;
  pinned: boolean;
  added_by: string | null;
};

const toItem = (r: ItemRow): SharedItem => ({
  id: r.id,
  parentId: r.parent_id,
  kind: r.kind,
  name: r.name,
  size: Number(r.size_bytes),
  mime: r.mime,
  url: r.url,
  updatedAt: r.updated_at,
  restricted: r.restricted,
  roles: r.roles ?? [],
  people: r.people ?? [],
  forMe: r.for_me,
  pinned: r.pinned,
  addedBy: r.added_by,
});

/** `asUser`: whoever manages looking as somebody of the service. */
export async function readTree(asUser?: string): Promise<SharedItem[] | null> {
  const supabase = await createClient();
  // More than 1000 rows come in pages (the server gives at most 1000 at a time)
  const rows: ItemRow[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase
      .rpc("shared_tree", asUser ? { p_as: asUser } : {})
      .order("id")
      .range(from, from + 999);
    if (error) {
      console.error("Could not read Shared Files:", error.message);
      return null;
    }
    rows.push(...(data as ItemRow[]));
    if ((data as ItemRow[]).length < 1000) break;
  }
  return rows.map(toItem);
}

export async function readPeople(): Promise<SharedPerson[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("shared_people");
  if (error) {
    console.error("Could not read the people:", error.message);
    return [];
  }
  return data as SharedPerson[];
}

export async function readRoles(): Promise<SharedRole[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("roles").select("code, name").eq("scope", "service").order("sort_order");
  if (error) {
    console.error("Could not read the roles:", error.message);
    return [];
  }
  return data;
}

export async function readSpace(): Promise<SharedSpace | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("shared_space");
  const row = (data as { used_bytes: number; total_gb: number }[] | null)?.[0];
  if (error || !row) return null;
  return { used: Number(row.used_bytes), total: row.total_gb * GB };
}

type BinRow = {
  id: string;
  kind: BinItem["kind"];
  name: string;
  location: string;
  deleted_at: string;
  deleted_by: string | null;
  size_bytes: number;
};

export async function readBin(): Promise<BinItem[] | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("shared_bin");
  if (error) {
    console.error("Could not read the Recycle Bin:", error.message);
    return null;
  }
  return (data as BinRow[]).map((r) => ({
    id: r.id,
    kind: r.kind,
    name: r.name,
    location: r.location,
    deletedAt: r.deleted_at,
    deletedBy: r.deleted_by,
    size: Number(r.size_bytes),
  }));
}
