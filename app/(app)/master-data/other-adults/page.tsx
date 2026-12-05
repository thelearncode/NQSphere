import { Suspense } from "react";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth } from "@/lib/auth/current-user";
import { isRelief } from "@/lib/forms/records";
import { PageLoading, PageTitle } from "@/components/app-shell/page-parts";
import { readListOrNotFound, RecordList } from "@/components/forms/record-list";
import { OtherAdultsNote } from "@/components/forms/other-adults-note";

// Master Data -> Other Adults: the people who live at the educator's own home or are there regularly
// (docs/base-other-adults.md, Irene, 05/12/2026). The Service Admin and her coordinators see them from her file in The
// Team (Irene, 04/12/2026), not from this menu entry. Each new person and every change goes for approval to her
// coordinators or the Service Admin. The questions are the form "other_adults" of the service (Master Data -> Forms).
async function MyOtherAdultsPage({ searchParams }: { searchParams: Promise<{ open?: string }> }) {
  const me = await requireAuth(AUTH.MASTER_DATA_OTHER_ADULTS);
  const [list, relief, { open }] = await Promise.all([
    readListOrNotFound("other_adults", me.id, me),
    isRelief(me.id),
    searchParams,
  ]);
  return (
    <>
      <PageTitle
        title="Other Adults"
        subtitle="People who live at your home, or are there regularly while you care for children."
      />
      {relief && (
        <p className="mb-4 rounded-lg bg-nq-warnbg px-3.5 py-2.5 text-[13px] text-nq-warn">
          Your professional details say you are a relief educator, without a home of your own for care, so you
          don&apos;t add people here. If that has changed, tell your coordinator.
        </p>
      )}
      <RecordList
        list={list}
        kindKey="other_adults"
        ownerId={me.id}
        me={me}
        about={["Educator", me.profile?.fullName ?? ""]}
        itemLabel="Person"
        icon="user-plus"
        openId={open}
        printTitle="Other Adults"
      />
      <OtherAdultsNote />
    </>
  );
}

export default function Page({ searchParams }: { searchParams: Promise<{ open?: string }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <MyOtherAdultsPage searchParams={searchParams} />
    </Suspense>
  );
}
