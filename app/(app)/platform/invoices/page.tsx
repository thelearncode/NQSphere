import { Suspense } from "react";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import { todayIn } from "@/lib/time-zones";
import { PageLoading, PageTitle, Panel } from "@/components/app-shell/page-parts";
import { SegmentedLinks } from "@/components/app-shell/segmented-links";
import { InvoiceList } from "@/components/billing/invoice-list";
import { PlanList } from "@/components/billing/plan-list";
import { PricesButton } from "@/components/billing/prices";
import { prepareInvoices, readInvoices, readPlans, readPrices } from "@/lib/billing/read";

// Platform -> Invoices (docs/base-facturacion.md): what to invoice in the accounting system of NQSphere, and the plan
// of each service. Nothing is sent from here (Irene, 23/12/2026).
async function Invoices({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const me = await requireAuth(AUTH.PLATFORM_BILLING_MANAGE);
  const planView = (await searchParams).view === "plans";
  // What is due and was not made yet appears as soon as the screen is opened.
  await prepareInvoices();
  const [prices, invoices, plans] = await Promise.all([readPrices(), readInvoices(), readPlans()]);

  const zone = timeZoneOf(me);
  const today = todayIn(zone);
  const write = (day: string) => formatDate(day, me.profile?.dateFormat ?? "dd/mm/yyyy", zone);
  const [year, month] = today.split("-").map(Number);
  const firstOfLastMonth = new Date(Date.UTC(year, month - 2, 1)).toISOString().slice(0, 10);

  const views = (
    <SegmentedLinks
      options={[
        { href: "/platform/invoices", label: "Invoices", on: !planView },
        { href: "/platform/invoices?view=plans", label: "Plans", on: planView },
      ]}
    />
  );

  return (
    <>
      <PageTitle
        title="Invoices"
        subtitle="What to invoice in your accounting system. Nothing is sent from here."
        beside={prices && <PricesButton prices={prices} />}
      />
      {!prices || !plans ? (
        <Panel>
          <p className="text-sm text-nq-ink2">The monthly billing is not ready yet: run its SQL in Supabase.</p>
        </Panel>
      ) : planView ? (
        <PlanList
          plans={plans.map((p) => ({ ...p, from: p.billingFrom ? write(p.billingFrom) : null }))}
          standardFee={prices.monthlyFee}
          earliest={firstOfLastMonth}
          views={views}
        />
      ) : (
        <InvoiceList
          manage
          today={today}
          views={views}
          invoices={invoices.map((i) => ({ ...i, issued: write(i.issueDate), done: i.invoicedOn ? write(i.invoicedOn) : null }))}
        />
      )}
    </>
  );
}

export default function Page({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Invoices searchParams={searchParams} />
    </Suspense>
  );
}
