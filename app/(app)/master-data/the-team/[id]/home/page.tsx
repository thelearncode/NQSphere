import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { BackLink, PageLoading, PageTitle } from "@/components/app-shell/page-parts";
import { RecordSheet } from "@/components/forms/record-sheet";

// The Team -> a person -> Home: the same sheet the educator fills in My Home (lib/forms, kind "home").
async function TeamHomePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await requireAuth(AUTH.MASTER_DATA_THE_TEAM);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data } = await supabase.from("app_users").select("full_name, service_id").eq("id", id).maybeSingle();
  if (!data || !me.service || data.service_id !== me.service.id) notFound();
  return (
    <>
      <BackLink href={`/master-data/the-team/${id}`} label={data.full_name} />
      <PageTitle title="Home" subtitle={`The home of ${data.full_name}.`} />
      <RecordSheet kindKey="home" recordId={id} me={me} about={["Educator", data.full_name]} />
    </>
  );
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <TeamHomePage params={params} />
    </Suspense>
  );
}
