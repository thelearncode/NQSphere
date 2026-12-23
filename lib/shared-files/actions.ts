"use server";

import { refresh } from "next/cache";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { AUTH } from "@/lib/auth/codes";
import { getCurrentUser, hasAuth } from "@/lib/auth/current-user";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { readBin, readSpace, readTree } from "./read";
import { extensionOf, FILE_TYPES, MAX_SHARED_BYTES, SHARED_BUCKET, type BinItem, type SharedItem } from "./types";

// Changes of Shared Files. The database checks who does each thing (functions shared_*); files go straight from the
// browser to the private bucket with a link signed here, and are read with links signed in ./open/[id].

const NOT_ALLOWED = "You can't do this.";
const UUID = /^[0-9a-f-]{36}$/i;
const isIds = (ids: string[]) => Array.isArray(ids) && ids.length > 0 && ids.length <= 500 && ids.every((i) => UUID.test(i));
const parentOk = (id: string | null) => id === null || UUID.test(id);

/** The service of whoever manages Shared Files; null for anybody else. */
async function managedService(): Promise<string | null> {
  const me = await getCurrentUser();
  return me?.service && hasAuth(me, AUTH.KNOWLEDGE_BASE_SHARED_FILES_MANAGE) ? me.service.id : null;
}

async function call(name: string, args: Record<string, unknown>, done: string): Promise<ActionResult & { id?: string }> {
  if (!(await managedService())) return fail(NOT_ALLOWED);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc(name, args);
  if (error) return fail(error.message);
  refresh();
  return { ...ok(done), id: typeof data === "string" ? data : undefined };
}

/** Answers the id of the new folder, so the screen can leave its name ready to be written. */
export async function addFolder(parentId: string | null, name: string): Promise<ActionResult & { id?: string }> {
  if (!parentOk(parentId)) return fail(NOT_ALLOWED);
  return call("shared_folder_add", { p_parent: parentId, p_name: String(name).slice(0, 200) }, "Folder created.");
}

export async function addLink(parentId: string | null, name: string, url: string) {
  if (!parentOk(parentId)) return fail(NOT_ALLOWED);
  return call("shared_link_add", { p_parent: parentId, p_name: String(name).slice(0, 200), p_url: String(url).slice(0, 2000) }, "Link added.");
}

export async function renameItem(id: string, name: string) {
  if (!UUID.test(id)) return fail(NOT_ALLOWED);
  return call("shared_rename", { p_id: id, p_name: String(name).slice(0, 200) }, "Renamed.");
}

export async function moveItems(ids: string[], targetId: string | null) {
  if (!isIds(ids) || !parentOk(targetId)) return fail(NOT_ALLOWED);
  return call("shared_move", { p_ids: ids, p_target: targetId }, "Moved.");
}

export async function setAccess(id: string, restricted: boolean, roles: string[], people: string[]) {
  if (!UUID.test(id) || !people.every((p) => UUID.test(p))) return fail(NOT_ALLOWED);
  return call("shared_access_set", { p_id: id, p_restricted: Boolean(restricted), p_roles: roles.map(String), p_people: people }, "Saved.");
}

export async function setPinned(id: string, pinned: boolean) {
  if (!UUID.test(id)) return fail(NOT_ALLOWED);
  return call("shared_pin", { p_id: id, p_pinned: Boolean(pinned) }, pinned ? "Pinned to Quick links." : "Removed from Quick links.");
}

export async function deleteItems(ids: string[]) {
  if (!isIds(ids)) return fail(NOT_ALLOWED);
  return call("shared_delete", { p_ids: ids }, "Moved to the Recycle Bin.");
}

export async function restoreItem(id: string) {
  if (!UUID.test(id)) return fail(NOT_ALLOWED);
  return call("shared_restore", { p_id: id }, "Restored.");
}

/** Deletes for good from the bin (null: what has been there for 30 days) and removes its files. */
async function purge(ids: string[] | null): Promise<string | null> {
  const service = await managedService();
  if (!service) return NOT_ALLOWED;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("shared_purge", { p_ids: ids });
  if (error) return error.message;
  const paths = ((data as string[] | null) ?? []).filter((p) => p.startsWith(`${service}/`));
  for (let i = 0; i < paths.length; i += 100) {
    const removed = await createAdminClient().storage.from(SHARED_BUCKET).remove(paths.slice(i, i + 100));
    if (removed.error) console.error("Could not remove files of Shared Files:", removed.error.message);
  }
  return null;
}

export async function deleteForever(ids: string[]): Promise<ActionResult> {
  if (!isIds(ids)) return fail(NOT_ALLOWED);
  const problem = await purge(ids);
  if (problem) return fail(problem);
  refresh();
  return ok("Deleted.");
}

/** The Recycle Bin. What has been in it for more than 30 days goes away when it is opened. */
export async function openBin(): Promise<{ items: BinItem[]; error?: undefined } | { items?: undefined; error: string }> {
  const problem = await purge(null);
  if (problem) return { error: problem };
  const items = await readBin();
  return items ? { items } : { error: "Could not read the Recycle Bin." };
}

/** "View as": what a person of the service sees. */
export async function viewAs(userId: string): Promise<{ items: SharedItem[]; error?: undefined } | { items?: undefined; error: string }> {
  if (!UUID.test(userId) || !(await managedService())) return { error: NOT_ALLOWED };
  const items = await readTree(userId);
  return items ? { items } : { error: "Could not read it." };
}

/** Before an upload: checks the person, the type and the space, and signs where the browser sends the file. */
export async function startUpload(
  name: string,
  size: number,
): Promise<{ path: string; token: string; error?: undefined } | { path?: undefined; token?: undefined; error: string }> {
  const service = await managedService();
  if (!service) return { error: NOT_ALLOWED };
  if (!FILE_TYPES[extensionOf(name)]) return { error: "This kind of file cannot be uploaded." };
  if (!(size >= 0) || size > MAX_SHARED_BYTES) return { error: "Files can be up to 50 MB. For a long video, add it as a link." };
  const space = await readSpace();
  if (!space) return { error: "Shared Files is not ready yet: run its SQL in Supabase." };
  if (space.used + size > space.total) return { error: "No space left. Delete something (and empty the Recycle Bin) or get more space in Billing." };
  const safe = String(name).replace(/[^A-Za-z0-9._-]+/g, "_").slice(-100) || "file";
  const path = `${service}/${crypto.randomUUID()}/${safe}`;
  const { data, error } = await createAdminClient().storage.from(SHARED_BUCKET).createSignedUploadUrl(path);
  if (error) return { error: `Could not start the upload: ${error.message}` };
  return { path, token: data.token };
}

/** After the upload: the file appears in its folder. If it cannot, the bytes are removed. */
export async function finishUpload(parentId: string | null, path: string, name: string): Promise<ActionResult> {
  const service = await managedService();
  if (!service || !parentOk(parentId) || !String(path).startsWith(`${service}/`) || path.includes("..")) return fail(NOT_ALLOWED);
  const supabase = await createClient();
  const { error } = await supabase.rpc("shared_file_add", { p_parent: parentId, p_path: path, p_name: String(name).slice(0, 200) });
  if (error) {
    // 23505: that file is already listed (the same answer sent twice). Its bytes stay.
    if (error.code !== "23505") await createAdminClient().storage.from(SHARED_BUCKET).remove([path]);
    return fail(error.message);
  }
  refresh();
  return ok("Uploaded.");
}
