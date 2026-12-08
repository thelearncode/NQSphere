import { Suspense } from "react";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import { todayIn } from "@/lib/time-zones";
import { BackLink, PageLoading, PageTitle, Panel } from "@/components/app-shell/page-parts";
import { InvoiceList } from "@/components/billing/invoice-list";
import { StoreCards } from "@/components/courses/store/store-cards";
import { readInvoices } from "@/lib/billing/read";
import { readStore } from "@/lib/courses/store-read";

// People -> Courses -> Course store (docs/base-cursos.md, "La tienda"): only the admin of the service sees what NQSphere
// offers, buys it for the team and finds its invoices (Irene, 08/12/2026).
async function Store() {
  const me = await requireAuth(AUTH.PEOPLE_COURSES_BUY);
  const [items, invoices] = await Promise.all([readStore(), me.service ? readInvoices(me.service.id) : []]);
  const zone = timeZoneOf(me);
  const write = (day: string) => formatDate(day, me.profile?.dateFormat ?? "dd/mm/yyyy", zone);
  return (
    <>
      <BackLink href="/people/courses" label="Courses" />
      <PageTitle title="Course store" subtitle="Courses made by NQSphere. Once you buy one, your team has it in Courses." />
      {items === null || items.length === 0 ? (
        <Panel className="max-w-xl">
          <p className="text-sm text-nq-ink2">
            {items === null ? "The store is not ready yet: run its SQL in Supabase." : "There are no courses in the store yet."}
          </p>
        </Panel>
      ) : (
        <StoreCards
          items={items.map((item) => {
            const invoice = invoices.find((i) => i.courseId === item.id && i.status !== "void");
            return { ...item, invoice: invoice ? { id: invoice.id, number: invoice.number } : null };
          })}
        />
      )}
      {invoices.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-2 text-base font-medium">Our invoices</h2>
          <InvoiceList today={todayIn(zone)} invoices={invoices.map((i) => ({ ...i, issued: write(i.issueDate), due: write(i.dueDate) }))} />
        </section>
      )}
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <Store />
    </Suspense>
  );
}
