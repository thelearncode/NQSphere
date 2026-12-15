import { Suspense } from "react";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { todayIn } from "@/lib/time-zones";
import { medicationDesign, readWritableChildren } from "@/lib/medication/read";
import { BackLink, PageLoading, PageTitle, Panel } from "@/components/app-shell/page-parts";
import { NewMedicationForm } from "@/components/medication/new-form";

// A new medication form (docs/base-medication.md, NQSphere). ?child=<id> when it comes from a child.

async function NewPage({ searchParams }: { searchParams: Promise<{ child?: string }> }) {
  const me = await requireAuth(AUTH.CARE_MEDICATION);
  const { child } = await searchParams;
  const serviceId = me.service?.id ?? "";
  const [children, design] = await Promise.all([readWritableChildren(me), medicationDesign(serviceId)]);
  const timeZone = timeZoneOf(me);
  const today = todayIn(timeZone);
  return (
    <>
      <BackLink href="/care/medication" label="Medication" />
      <PageTitle title="New medication form" subtitle="Fill it in, save it, then the parent signs." />
      {children.length === 0 ? (
        <Panel>
          <p className="text-[13px] text-nq-ink3">
            You can write medication forms for the children you look after, or for your own children. There are none yet.
          </p>
        </Panel>
      ) : (
        <NewMedicationForm
          design={design}
          childOptions={children.map((c) => ({ id: c.id, name: c.name }))}
          childId={children.find((c) => c.id === child)?.id ?? children[0].id}
          initial={{ how: "set_days", days: ["mon", "tue", "wed", "thu", "fri"], start_date: today, end_date: today }}
          sheet={{ serviceId, dateFormat: me.profile?.dateFormat ?? "dd/mm/yyyy", timeZone, today }}
        />
      )}
    </>
  );
}

export default function Page({ searchParams }: { searchParams: Promise<{ child?: string }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <NewPage searchParams={searchParams} />
    </Suspense>
  );
}
