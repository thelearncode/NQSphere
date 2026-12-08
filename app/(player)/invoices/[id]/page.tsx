import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AUTH } from "@/lib/auth/codes";
import { getCurrentUser, hasAuth, timeZoneOf } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import { PageLoading } from "@/components/app-shell/page-parts";
import { InvoiceSheet } from "@/components/billing/invoice-sheet";
import { PrintButton } from "@/components/courses/print-button";
import { Button } from "@/components/ui/button";
import { readInvoice } from "@/lib/billing/read";

// One invoice, for NQSphere and for the admin of the service that bought (RLS decides which ones each sees).
async function OneInvoice({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await getCurrentUser();
  const platform = hasAuth(me, AUTH.PLATFORM_BILLING_MANAGE);
  if (!me || (!platform && !hasAuth(me, AUTH.PEOPLE_COURSES_BUY))) notFound();
  const invoice = await readInvoice(id);
  if (!invoice) notFound();
  const write = (day: string) => formatDate(day, me.profile?.dateFormat ?? "dd/mm/yyyy", timeZoneOf(me));
  return (
    <div className="min-h-svh bg-nq-page p-4 text-sm sm:p-8 print:min-h-0 print:bg-white print:p-0">
      <div className="mx-auto mb-4 flex max-w-[800px] justify-between gap-2 print:hidden">
        <Button asChild variant="outline" size="sm">
          <Link href={platform ? "/platform/invoices" : "/people/courses/store"}>
            <ArrowLeft />
            {platform ? "Invoices" : "Course store"}
          </Link>
        </Button>
        <PrintButton />
      </div>
      <InvoiceSheet
        invoice={invoice}
        issued={write(invoice.issueDate)}
        due={write(invoice.dueDate)}
        paid={invoice.paidOn ? write(invoice.paidOn) : null}
      />
    </div>
  );
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="p-8">
          <PageLoading />
        </div>
      }
    >
      <OneInvoice params={params} />
    </Suspense>
  );
}
