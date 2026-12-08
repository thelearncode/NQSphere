import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import { todayIn } from "@/lib/time-zones";
import { BackLink, PageLoading, PageTitle } from "@/components/app-shell/page-parts";
import { ActionList } from "@/components/meetings/action-list";
import { actionRows } from "@/lib/meetings/action-rows";
import { readActions } from "@/lib/meetings/read";

// My actions: what the person said they would do, to mark it done. Reached from To do and the Calendar, so it also
// serves who has no menu Meetings and Decisions (docs/base-reuniones.md).

async function MyActionsPage() {
  const me = await requireAuth(AUTH.CALENDAR);
  if (!me.service) notFound();
  const zone = timeZoneOf(me);
  const format = me.profile?.dateFormat ?? "dd/mm/yyyy";
  const rows = actionRows(await readActions({ assignee: me.id }), { today: todayIn(zone), write: (d) => formatDate(d, format, zone) });
  return (
    <>
      <BackLink href="/calendar" label="Calendar" />
      <PageTitle title="My actions" subtitle="What you said you would do" />
      <ActionList id="my-actions" rows={rows} manages={false} show={{ who: false, from: false }} />
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <MyActionsPage />
    </Suspense>
  );
}
