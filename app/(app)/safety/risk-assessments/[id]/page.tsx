import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PageLoading } from "@/components/app-shell/page-parts";
import { RaEditor } from "@/components/risk/ra-editor";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { readRiskFile } from "@/lib/risk/read";
import { todayIn } from "@/lib/time-zones";

// One risk assessment (docs/base-risk-assessments.md).

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Assessment params={params} />
    </Suspense>
  );
}

async function Assessment({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireAuth(AUTH.SAFETY_RISK_ASSESSMENTS);
  const { id } = await params;
  const file = await readRiskFile(me, id);
  if (!file || !me.service) notFound();
  return (
    <RaEditor
      key={file.id}
      file={file}
      serviceId={me.service.id}
      dateFormat={me.profile?.dateFormat ?? "dd/mm/yyyy"}
      timeZone={timeZoneOf(me)}
      today={todayIn(timeZoneOf(me))}
    />
  );
}
