import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { PageLoading } from "@/components/app-shell/page-parts";

// Where a device opens from Approvals or To do (lib/approvals/kinds.ts): her own list if it is hers, otherwise the list
// in her file in The Team, with the device open. RLS says if the person may see it at all.
async function OpenDevice({ params }: { params: Promise<{ id: string }> }): Promise<never> {
  const { id } = await params;
  const me = await getCurrentUser();
  if (!me || !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data } = await supabase.from("digital_devices").select("person_id").eq("id", id).maybeSingle();
  if (!data) notFound();
  return redirect(
    data.person_id === me.id
      ? `/master-data/digital-devices?open=${id}`
      : `/master-data/the-team/${data.person_id}/digital-devices?open=${id}`,
  );
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <OpenDevice params={params} />
    </Suspense>
  );
}
