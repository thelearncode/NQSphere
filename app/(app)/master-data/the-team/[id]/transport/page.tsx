import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { BackLink, PageLoading } from "@/components/app-shell/page-parts";
import { TransportScreen } from "@/components/transport/transport-screen";

// The Team -> an educator -> Transport: the same screen the educator has in Master Data -> Transport. Who changes it:
// herself, her coordinators and who manages the team; her assistants and reliefs only see (Irene, 04/12/2026).
async function TeamTransportPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ open?: string }>;
}) {
  const [{ id }, { open }] = await Promise.all([params, searchParams]);
  const me = await requireAuth(AUTH.MASTER_DATA_THE_TEAM);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data } = await supabase.from("app_users").select("full_name, service_id").eq("id", id).maybeSingle();
  if (!data || !me.service || data.service_id !== me.service.id) notFound();
  return (
    <>
      <BackLink href={`/master-data/the-team/${id}`} label={data.full_name} />
      <TransportScreen
        ownerId={id}
        ownerName={data.full_name}
        me={me}
        subtitle={`The vehicles and car seats of ${data.full_name}.`}
        openId={open}
      />
    </>
  );
}

export default function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ open?: string }>;
}) {
  return (
    <Suspense fallback={<PageLoading />}>
      <TeamTransportPage params={params} searchParams={searchParams} />
    </Suspense>
  );
}
