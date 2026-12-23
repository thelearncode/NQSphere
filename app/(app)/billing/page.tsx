import { Suspense } from "react";
import Link from "next/link";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth, requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import { todayIn } from "@/lib/time-zones";
import { PageLoading, PageTitle, Panel } from "@/components/app-shell/page-parts";
import { InvoiceList } from "@/components/billing/invoice-list";
import { StorageCard } from "@/components/billing/storage-card";
import { money } from "@/lib/billing/money";
import { readInvoices, readMyPlan } from "@/lib/billing/read";
import { readSpace } from "@/lib/shared-files/read";

// Billing, for the admin of a service (docs/base-facturacion.md): what the service pays, its storage and what was
// charged. NQSphere makes the real invoices in its accounting system.
async function Billing() {
  const me = await requireAuth(AUTH.BILLING_MANAGE);
  const [plan, invoices, space] = await Promise.all([readMyPlan(), me.service ? readInvoices(me.service.id) : [], readSpace()]);
  const zone = timeZoneOf(me);
  const today = todayIn(zone);
  const write = (day: string) => formatDate(day, me.profile?.dateFormat ?? "dd/mm/yyyy", zone);

  return (
    <>
      <PageTitle title="Billing" subtitle="What your service pays NQSphere, and your storage." />
      {!plan ? (
        <Panel>
          <p className="text-sm text-nq-ink2">Billing is not ready yet: run its SQL in Supabase.</p>
        </Panel>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel>
            <h2 className="text-base font-medium">Monthly fee</h2>
            <p className="mt-1 text-sm text-nq-ink2">
              {!plan.billingFrom
                ? "Your service is not charged yet."
                : `${money(plan.monthlyFee)}${plan.gst ? " + GST" : ""} a month, from ${write(plan.billingFrom)}.`}
            </p>
            {hasAuth(me, AUTH.PEOPLE_COURSES_BUY) && (
              <p className="mt-3 text-[13px] text-nq-ink2">
                Courses for your team are bought one by one in the{" "}
                <Link href="/people/courses/store" className="text-nq-acc hover:underline">
                  Course store
                </Link>
                .
              </p>
            )}
          </Panel>
          <StorageCard plan={plan} used={space?.used ?? null} />
        </div>
      )}
      <section className="mt-8">
        <h2 className="mb-2 text-base font-medium">Charges</h2>
        <InvoiceList
          today={today}
          invoices={invoices.map((i) => ({ ...i, issued: write(i.issueDate), done: null }))}
        />
      </section>
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <Billing />
    </Suspense>
  );
}
