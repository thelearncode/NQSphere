import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { todayIn } from "@/lib/time-zones";
import { PageLoading } from "@/components/app-shell/page-parts";
import { SentScreen } from "@/components/noticeboard/sent-screen";
import { readSent, readWriter } from "@/lib/noticeboard/read";

// Noticeboard -> Sent: only who writes (docs/base-updates.md, "Sent").
async function SentPage() {
  const me = await requireAuth(AUTH.COMMUNICATION_NOTICEBOARD);
  const writer = await readWriter(me);
  if (!writer) notFound();
  const rows = await readSent(me);
  const timeZone = timeZoneOf(me);
  return (
    <SentScreen
      rows={rows}
      writer={writer}
      dates={{ dateFormat: me.profile?.dateFormat ?? "dd/mm/yyyy", timeZone, today: todayIn(timeZone) }}
    />
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <SentPage />
    </Suspense>
  );
}
