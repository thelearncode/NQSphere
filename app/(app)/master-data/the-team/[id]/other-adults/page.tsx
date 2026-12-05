import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { BackLink, PageLoading, PageTitle } from "@/components/app-shell/page-parts";
import { readListOrNotFound, RecordList } from "@/components/forms/record-list";
import { OtherAdultsNote } from "@/components/forms/other-adults-note";

// The Team -> an educator -> Other Adults: the same list she has in Master Data -> Other Adults
// (docs/base-other-adults.md). Her coordinators and who manages the team change them, and saving approves them ("Save
// and approve"); a person who waits is decided here too. Who only sees them (SERVICE.ALL_DATA without
// managing the team) gets a summary (Irene, 05/12/2026): name, relationship, lives or visits, age and the WWC expiry,
// and a row does not open. Her assistant and her reliefs see nothing (Irene, 05/12/2026).
async function TeamOtherAdultsPage({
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
  const list = await readListOrNotFound("other_adults", id, me);
  return (
    <>
      <BackLink href={`/master-data/the-team/${id}`} label={data.full_name} />
      <PageTitle
        title="Other Adults"
        subtitle={`People who live at the home of ${data.full_name}, or are there regularly while she cares for children.`}
      />
      {!list.canEdit && (
        <p className="mb-4 rounded-lg bg-nq-page px-3.5 py-2.5 text-[13px] text-nq-ink2">
          {list.summaryKeys
            ? `You work with ${data.full_name}: you can see who is at her home and whether their Working with Children Check is current, not their details.`
            : `You can see the people at the home of ${data.full_name}, not change them.`}
        </p>
      )}
      <RecordList
        list={list}
        kindKey="other_adults"
        ownerId={id}
        me={me}
        about={["Educator", data.full_name]}
        itemLabel="Person"
        icon="user-plus"
        openId={open}
        printTitle="Other Adults"
      />
      <OtherAdultsNote />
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
      <TeamOtherAdultsPage params={params} searchParams={searchParams} />
    </Suspense>
  );
}
