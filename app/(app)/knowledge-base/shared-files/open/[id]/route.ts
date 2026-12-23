import { type NextRequest, NextResponse } from "next/server";
import { AUTH } from "@/lib/auth/codes";
import { getCurrentUser, hasAuth } from "@/lib/auth/current-user";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { SHARED_BUCKET } from "@/lib/shared-files/types";

// Opens a file of Shared Files: checks (in the database) that the person sees it and sends them to a link that works for
// five minutes. ?download=1 saves it instead of showing it.
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await getCurrentUser();
  if (!me || !hasAuth(me, AUTH.KNOWLEDGE_BASE_SHARED_FILES) || !/^[0-9a-f-]{36}$/i.test(id)) {
    return new Response("Not found", { status: 404 });
  }
  const supabase = await createClient();
  const { data } = await supabase.rpc("shared_file", { p_id: id });
  const found = (data as { path: string; name: string }[] | null)?.[0];
  if (!found) return new Response("This file is not there, or it is not shared with you.", { status: 404 });

  const download = request.nextUrl.searchParams.get("download") === "1";
  const signed = await createAdminClient()
    .storage.from(SHARED_BUCKET)
    .createSignedUrl(found.path, 300, download ? { download: found.name } : undefined);
  if (signed.error) return new Response("The file could not be opened.", { status: 500 });
  return NextResponse.redirect(signed.data.signedUrl);
}
