import { Suspense } from "react";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import { todayIn } from "@/lib/time-zones";
import { PageLoading, PageTitle, Panel } from "@/components/app-shell/page-parts";
import { InvoiceDetails } from "@/components/billing/invoice-details";
import { InvoiceList } from "@/components/billing/invoice-list";
import { readBillingSettings, readInvoices } from "@/lib/billing/read";
import { canInvoice } from "@/lib/billing/types";

// Platform -> Invoices (docs/base-cursos.md, "Comprar un curso"): what services bought, and whether it is paid.
async function Invoices() {
  const me = await requireAuth(AUTH.PLATFORM_BILLING_MANAGE);
  const [settings, invoices] = await Promise.all([readBillingSettings(), readInvoices()]);
  const zone = timeZoneOf(me);
  const write = (day: string) => formatDate(day, me.profile?.dateFormat ?? "dd/mm/yyyy", zone);
  return (
    <>
      <PageTitle
        title="Invoices"
        subtitle="An invoice is made by itself when a service buys."
        beside={settings && <InvoiceDetails settings={settings} />}
      />
      {!settings ? (
        <Panel className="max-w-xl">
          <p className="text-sm text-nq-ink2">Invoices are not ready yet: run their SQL in Supabase.</p>
        </Panel>
      ) : (
        <>
          {!canInvoice(settings) && (
            <p className="mb-3 text-[13px] text-nq-warn">
              Fill in Invoice details (business name and ABN): until then no service can buy a course with a price.
            </p>
          )}
          <InvoiceList
            manage
            today={todayIn(zone)}
            invoices={invoices.map((i) => ({ ...i, issued: write(i.issueDate), due: write(i.dueDate) }))}
          />
        </>
      )}
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <Invoices />
    </Suspense>
  );
}
