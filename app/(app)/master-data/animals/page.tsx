import { Suspense } from "react";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth } from "@/lib/auth/current-user";
import { isRelief } from "@/lib/forms/records";
import { PageLoading, PageTitle } from "@/components/app-shell/page-parts";
import { readListOrNotFound, RecordList } from "@/components/forms/record-list";

// Master Data -> Animals: the animals at the educator's own home (docs/base-animals.md, 05/12/2026). The Service Admin
// and her coordinators see them from her file in The Team (Irene, 04/12/2026), not from this menu entry. The questions
// are the form "animals" of the service (Master Data -> Forms).
async function MyAnimalsPage() {
  const me = await requireAuth(AUTH.MASTER_DATA_ANIMALS);
  const [list, relief] = await Promise.all([readListOrNotFound("animals", me.id, me), isRelief(me.id)]);
  return (
    <>
      <PageTitle title="Animals" subtitle="The animals at your home: one sheet each, with their photos and vet records." />
      {relief && (
        <p className="mb-4 rounded-lg bg-nq-warnbg px-3.5 py-2.5 text-[13px] text-nq-warn">
          Your professional details say you are a relief educator, without a home of your own for care, so you
          don&apos;t add animals. If that has changed, tell your coordinator.
        </p>
      )}
      <RecordList
        list={list}
        kindKey="animals"
        ownerId={me.id}
        me={me}
        about={["Educator", me.profile?.fullName ?? ""]}
        itemLabel="Animal"
        icon="paw"
      />
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <MyAnimalsPage />
    </Suspense>
  );
}
