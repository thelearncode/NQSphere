import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { PageLoading } from "@/components/app-shell/page-parts";

// Where a person of Other Adults opens from Approvals or To do (lib/approvals/kinds.ts): her own list if it is hers,
// otherwise the list in her file in The Team, with the person open. RLS says if the person logged in may see it.
async function OpenOtherAdult({ params }: { params: Promise<{ id: string }> }): Promise<never> {
  const { id } = await params;
  const me = await getCurrentUser();
  if (!me || !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data } = await supabase.from("other_adults").select("educator_id").eq("id", id).maybeSingle();
  if (!data) notFound();
  return redirect(
    data.educator_id === me.id
      ? `/master-data/other-adults?open=${id}`
      : `/master-data/the-team/${data.educator_id}/other-adults?open=${id}`,
  );
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <OpenOtherAdult params={params} />
    </Suspense>
  );
}
