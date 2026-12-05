import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { FILES_BUCKET } from "@/lib/files/bucket";

// Pieza común (lib/files/upload.ts uploads; this reads): the bucket is private, so a file is seen through a link the
// server signs for 1 hour, and only after the screen has checked the person may see it. Only paths inside the folder
// asked for are signed: a path of another menu or service that slipped into a row is never opened.

/** Signed links (path -> url, 1 hour) of the paths that are inside `folder` ("<service id>/<menu>/..."). */
export async function signPaths(folder: string, paths: string[]): Promise<Record<string, string>> {
  const mine = [...new Set(paths.filter((p) => typeof p === "string" && p.startsWith(folder) && !p.includes("..")))];
  if (!mine.length) return {};
  const { data, error } = await createAdminClient().storage.from(FILES_BUCKET).createSignedUrls(mine, 3600);
  if (error || !data) return {};
  const links: Record<string, string> = {};
  for (const item of data) if (item.path && item.signedUrl) links[item.path] = item.signedUrl;
  return links;
}

/** Removes files of a folder from the bucket (a message deleted where the original is not kept). */
export async function removePaths(folder: string, paths: string[]): Promise<void> {
  const mine = [...new Set(paths.filter((p) => typeof p === "string" && p.startsWith(folder) && !p.includes("..")))];
  if (!mine.length) return;
  const { error } = await createAdminClient().storage.from(FILES_BUCKET).remove(mine);
  if (error) console.error("Could not remove files:", error.message);
}
