import { Suspense } from "react";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { todayIn } from "@/lib/time-zones";
import { medicationDesign, planLink, readConditionPlans, readWritableChildren } from "@/lib/medication/read";
import { BackLink, PageLoading, PageTitle, Panel } from "@/components/app-shell/page-parts";
import { NewMedicationForm } from "@/components/medication/new-form";

// A new medication form (docs/base-medication.md, NQSphere). ?child=<id> when it comes from a child. From a Medical
// Conditions plan: ?plan=<id>&condition=<text>&type=if_needed (the child, what it is for and "Only if needed" come filled).

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type Query = { child?: string; plan?: string; condition?: string; type?: string };

async function NewPage({ searchParams }: { searchParams: Promise<Query> }) {
  const me = await requireAuth(AUTH.CARE_MEDICATION);
  const { child, plan, condition, type } = await searchParams;
  const planId = plan && UUID.test(plan) ? plan : null;
  const serviceId = me.service?.id ?? "";
  const [children, design] = await Promise.all([readWritableChildren(me), medicationDesign(serviceId)]);
  const plans = await readConditionPlans(children.map((c) => c.id));
  const from = planId ? planLink(planId, plans.find((p) => p.id === planId)?.kind) : null;
  const timeZone = timeZoneOf(me);
  const today = todayIn(timeZone);
  return (
    <>
      <BackLink
        href={from?.href ?? "/care/medication"}
        label={from?.label ?? "Medication"}
      />
      <PageTitle title="New medication form" subtitle="Fill it in and save it. A parent who can authorise it signs here; if not, the parent signs after." />
      {children.length === 0 ? (
        <Panel>
          <p className="text-[13px] text-nq-ink3">
            You can write medication forms for the children you look after, or for your own children if you are set as able to authorise medication
            (ask the service). There are none yet.
          </p>
        </Panel>
      ) : (
        <NewMedicationForm
          design={design}
          childOptions={children.filter((c) => !planId || c.id === child).map((c) => {
            const mine = c.people.find((p) => p.isMe && p.canAuthorise && p.inApp);
            return { id: c.id, name: c.name, signer: mine ? { contactId: mine.contactId, name: mine.name } : null };
          })}
          childId={children.find((c) => c.id === child)?.id ?? children[0].id}
          initial={{
            how: type === "if_needed" ? "if_needed" : "set_days",
            days: ["mon", "tue", "wed", "thu", "fri"],
            start_date: today,
            end_date: today,
            ...(condition?.trim() ? { purpose: condition.trim().slice(0, 200) } : {}),
          }}
          plans={plans}
          planId={planId}
          backHref={from?.href ?? "/care/medication"}
          sheet={{ serviceId, dateFormat: me.profile?.dateFormat ?? "dd/mm/yyyy", timeZone, today }}
        />
      )}
    </>
  );
}

export default function Page({ searchParams }: { searchParams: Promise<Query> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <NewPage searchParams={searchParams} />
    </Suspense>
  );
}
