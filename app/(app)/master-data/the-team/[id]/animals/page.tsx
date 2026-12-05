import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { BackLink, PageLoading, PageTitle } from "@/components/app-shell/page-parts";
import { readListOrNotFound, RecordList } from "@/components/forms/record-list";

// The Team -> an educator -> Animals: the same list the educator has in Master Data -> Animals. Who changes them:
// herself, her coordinators and who manages the team; SERVICE.ALL_DATA only sees them; her assistant and reliefs,
// nothing (Irene, 05/12/2026).
async function TeamAnimalsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await requireAuth(AUTH.MASTER_DATA_THE_TEAM);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data } = await supabase.from("app_users").select("full_name, service_id").eq("id", id).maybeSingle();
  if (!data || !me.service || data.service_id !== me.service.id) notFound();
  const list = await readListOrNotFound("animals", id, me);
  return (
    <>
      <BackLink href={`/master-data/the-team/${id}`} label={data.full_name} />
      <PageTitle title="Animals" subtitle={`The animals at the home of ${data.full_name}.`} />
      {!list.canEdit && (
        <p className="mb-4 rounded-lg bg-nq-page px-3.5 py-2.5 text-[13px] text-nq-ink2">
          You work with {data.full_name}: you can see her animals, not change them.
        </p>
      )}
      <RecordList
        list={list}
        kindKey="animals"
        ownerId={id}
        me={me}
        about={["Educator", data.full_name]}
        itemLabel="Animal"
        icon="paw"
      />
    </>
  );
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <TeamAnimalsPage params={params} />
    </Suspense>
  );
}
