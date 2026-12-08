"use server";

import { refresh } from "next/cache";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { LOGO_BUCKET, LOGO_MAX_BYTES } from "@/lib/services/logo";

// The logo of a service, from Platform -> Services (PLATFORM.SERVICES.MANAGE). The file arrives already made small by
// the browser (logo-panel.tsx). Only the server writes in the bucket.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

/** Writes (or takes away) the logo of the service and removes the file it replaces. */
async function setLogo(serviceId: string, path: string | null): Promise<string | null> {
  const supabase = await createClient();
  const { data: before } = await supabase.from("services").select("logo_path").eq("id", serviceId).maybeSingle();
  const { data, error } = await supabase.from("services").update({ logo_path: path }).eq("id", serviceId).select("id");
  if (error) return error.message;
  if (!data.length) return "Service not found.";
  const old = before?.logo_path as string | null | undefined;
  if (old && old !== path) await createAdminClient().storage.from(LOGO_BUCKET).remove([old]);
  return null;
}

export async function saveServiceLogo(serviceId: string, form: FormData): Promise<ActionResult> {
  await requireAuth(AUTH.PLATFORM_SERVICES_MANAGE);
  const file = form.get("file");
  if (!UUID.test(serviceId) || !(file instanceof File)) return fail("Choose the logo.");
  if (file.size > LOGO_MAX_BYTES) return fail("This picture is too heavy. Try a simpler one.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!PNG.every((b, i) => bytes[i] === b)) return fail("Choose a PNG, JPG or WebP picture.");

  const path = `${serviceId}/${crypto.randomUUID()}.png`;
  const storage = createAdminClient().storage.from(LOGO_BUCKET);
  const { error } = await storage.upload(path, bytes, { contentType: "image/png", cacheControl: "31536000" });
  if (error) return fail(`Could not upload the logo: ${error.message}`);
  const problem = await setLogo(serviceId, path);
  if (problem) {
    await storage.remove([path]);
    return fail(`Could not save the logo: ${problem}`);
  }
  refresh();
  return ok("Saved. Everybody of the service sees it now.");
}

export async function removeServiceLogo(serviceId: string): Promise<ActionResult> {
  await requireAuth(AUTH.PLATFORM_SERVICES_MANAGE);
  if (!UUID.test(serviceId)) return fail("Service not found.");
  const problem = await setLogo(serviceId, null);
  if (problem) return fail(`Could not remove it: ${problem}`);
  refresh();
  return ok("Removed.");
}
