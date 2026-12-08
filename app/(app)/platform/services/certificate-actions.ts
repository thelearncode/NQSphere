"use server";

import { refresh } from "next/cache";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { cleanFormat, SIGNATURE_MAX_CHARS, type CertificateFormat } from "@/lib/courses/certificate-format";

// The certificate of a service, from Platform -> Services (PLATFORM.SERVICES.MANAGE; RLS checks it again).

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function saveCertificateFormat(serviceId: string, input: CertificateFormat): Promise<ActionResult> {
  await requireAuth(AUTH.PLATFORM_SERVICES_MANAGE);
  if (!UUID.test(serviceId)) return fail("Service not found.");
  if ((input?.signature?.length ?? 0) > SIGNATURE_MAX_CHARS) {
    return fail("The picture of the signature is too heavy. Try a closer, simpler photo.");
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("services")
    .update({ certificate: cleanFormat(input) })
    .eq("id", serviceId)
    .select("id");
  if (error) return fail(`Could not save the certificate: ${error.message}`);
  if (!data.length) return fail("Service not found.");
  refresh();
  return ok("Saved. Certificates completed from now on use it.");
}
