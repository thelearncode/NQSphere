import { Suspense } from "react";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth } from "@/lib/auth/current-user";
import { PageLoading, PageTitle } from "@/components/app-shell/page-parts";
import { readListOrNotFound, RecordList } from "@/components/forms/record-list";

// Master Data -> Digital Devices: the devices the service authorised or supplied to the person logged in, for photos
// and videos of the children (docs/base-digital-devices.md). Only her own (Irene, 04/12/2026); the Service Admin and her
// coordinators see them from her file in The Team. Every save goes for approval to her coordinators or the Service
// Admin (Irene, 05/12/2026). The questions are the form "digital_devices" of the service (Master Data -> Forms).
async function MyDevicesPage({ searchParams }: { searchParams: Promise<{ open?: string }> }) {
  const me = await requireAuth(AUTH.MASTER_DATA_DIGITAL_DEVICES);
  const [list, { open }] = await Promise.all([readListOrNotFound("digital_devices", me.id, me), searchParams]);
  const assistant = list.ctx.roles?.includes("ASSISTANT") && !list.ctx.roles.includes("EDUCATOR");
  return (
    <>
      <PageTitle
        title="Digital Devices"
        subtitle="The devices you use for photos and videos of the children: only ones the service supplied or authorised."
      />
      <p className="mb-4 rounded-lg bg-nq-page px-3.5 py-2.5 text-[13px] text-nq-ink2">
        Use a device for photos or videos of the children only once it is approved. Never use a personal device for them.
      </p>
      <RecordList
        list={list}
        kindKey="digital_devices"
        ownerId={me.id}
        me={me}
        about={[assistant ? "Assistant" : "Educator", me.profile?.fullName ?? ""]}
        itemLabel="Device"
        icon="smartphone"
        openId={open}
      />
    </>
  );
}

export default function Page({ searchParams }: { searchParams: Promise<{ open?: string }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <MyDevicesPage searchParams={searchParams} />
    </Suspense>
  );
}
