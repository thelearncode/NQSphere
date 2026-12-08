import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

// The logo of a service (Irene, 08/12/2026; docs/base-marca.md): at the top of everybody's menu and on the course
// certificate. A logo is not a secret, so it lives in a public bucket: one address that the browser keeps.

export const LOGO_BUCKET = "logos";
export const LOGO_MAX_BYTES = 500 * 1024;

export type Logo = { url: string };

/** `ready`: false until its SQL is run; the menu then shows the initial, as before. */
export const readLogo = cache(async (serviceId: string): Promise<{ ready: boolean; logo: Logo | null }> => {
  const supabase = await createClient();
  const { data, error } = await supabase.from("services").select("logo_path").eq("id", serviceId).maybeSingle();
  if (error) return { ready: false, logo: null };
  if (!data?.logo_path) return { ready: true, logo: null };
  const url = supabase.storage.from(LOGO_BUCKET).getPublicUrl(data.logo_path as string).data.publicUrl;
  return { ready: true, logo: { url } };
});
