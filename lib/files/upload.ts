"use client";

import { createClient } from "@/lib/supabase/client";
import { shrinkImage } from "@/lib/files/shrink-image";
import { FILES_BUCKET, MAX_FILE_BYTES } from "@/lib/files/bucket";

// Pieza común (decided with Chat, 06/12/2026; docs/base-helpdesk.md, "Piezas comunes"): uploading a file from the
// browser straight to the private bucket, without passing through the server of the app (it limits the size). Photos
// are made smaller first. The first folder of the path is always the service (the bucket's policy only lets a person
// upload into her own service); each menu has its folder inside. Files are read with signed links made on the server.

/** A file already uploaded, as a menu keeps it (a jsonb array in its table). */
export type StoredFile = { path: string; name: string; size: number; type: string };

/** What a menu lets people attach: PDF and photos. */
export const FILE_ACCEPT = "application/pdf,image/jpeg,image/png,image/webp";

/** Uploads one file into a folder of the bucket ("<service id>/<menu>/"); answers the file or what went wrong. */
export async function uploadToFolder(folder: string, original: File): Promise<StoredFile | { error: string }> {
  const file = await shrinkImage(original);
  if (file.size > MAX_FILE_BYTES) return { error: `"${original.name}" is too big (at most ${MAX_FILE_BYTES / 1024 / 1024} MB).` };
  const safe = file.name.replace(/[^A-Za-z0-9._-]+/g, "_").slice(-100) || "file";
  const path = `${folder}${crypto.randomUUID()}/${safe}`;
  const { error } = await createClient()
    .storage.from(FILES_BUCKET)
    .upload(path, file, { contentType: file.type || undefined, upsert: false });
  if (error) return { error: `"${original.name}" could not be uploaded: ${error.message}` };
  return { path, name: original.name.slice(0, 200), size: file.size, type: file.type };
}
