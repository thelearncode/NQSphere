import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { BackLink, PageLoading, PageTitle } from "@/components/app-shell/page-parts";
import { readListOrNotFound, RecordList } from "@/components/forms/record-list";

// The Team -> a person -> Digital Devices: the same list she has in Master Data -> Digital Devices
// (docs/base-digital-devices.md). Her coordinators and who manages the team change them, and saving approves them
// ("Save and approve", Irene, 05/12/2026); a device that waits is decided here too. SERVICE.ALL_DATA only sees them;
// her assistant and reliefs, nothing.
async function TeamDevicesPage({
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
  const list = await readListOrNotFound("digital_devices", id, me);
  const assistant = list.ctx.roles?.includes("ASSISTANT") && !list.ctx.roles.includes("EDUCATOR");
  return (
    <>
      <BackLink href={`/master-data/the-team/${id}`} label={data.full_name} />
      <PageTitle
        title="Digital Devices"
        subtitle={`The devices ${data.full_name} uses for photos and videos of the children.`}
      />
      {!list.canEdit && (
        <p className="mb-4 rounded-lg bg-nq-page px-3.5 py-2.5 text-[13px] text-nq-ink2">
          You work with {data.full_name}: you can see her devices, not change them.
        </p>
      )}
      <RecordList
        list={list}
        kindKey="digital_devices"
        ownerId={id}
        me={me}
        about={[assistant ? "Assistant" : "Educator", data.full_name]}
        itemLabel="Device"
        icon="smartphone"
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
      <TeamDevicesPage params={params} searchParams={searchParams} />
    </Suspense>
  );
}
