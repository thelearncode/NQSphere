import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import { PageLoading } from "@/components/app-shell/page-parts";
import { CertificateSheet } from "@/components/courses/certificate-sheet";
import { PrintButton } from "@/components/courses/print-button";
import { Button } from "@/components/ui/button";
import { readCertificate } from "@/lib/courses/certificate";

async function Certificate({ params }: { params: Promise<{ enrolmentId: string }> }) {
  const { enrolmentId } = await params;
  const me = await requireAuth(AUTH.PEOPLE_COURSES);
  const found = await readCertificate(enrolmentId);
  if (!found) notFound();
  const write = (day: string) => formatDate(day, me.profile?.dateFormat ?? "dd/mm/yyyy", timeZoneOf(me));
  return (
    <div className="min-h-svh bg-nq-page p-4 text-sm sm:p-8 print:min-h-0 print:bg-white print:p-0">
      <div className="mx-auto mb-4 flex max-w-[900px] justify-between gap-2 print:hidden">
        <Button asChild variant="outline" size="sm">
          <Link href="/people/courses">
            <ArrowLeft />
            Courses
          </Link>
        </Button>
        <PrintButton />
      </div>
      <CertificateSheet
        person={found.person}
        service={found.service}
        logo={found.logo}
        format={found.format}
        title={found.title}
        completed={write(found.completedOn)}
        until={found.validUntil ? write(found.validUntil) : null}
        number={found.id.slice(0, 8).toUpperCase()}
      />
    </div>
  );
}

export default function Page({ params }: { params: Promise<{ enrolmentId: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="p-8">
          <PageLoading />
        </div>
      }
    >
      <Certificate params={params} />
    </Suspense>
  );
}
