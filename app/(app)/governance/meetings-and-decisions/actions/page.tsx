import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import { todayIn } from "@/lib/time-zones";
import { PageLoading } from "@/components/app-shell/page-parts";
import { ActionButton } from "@/components/meetings/action-form";
import { ActionList } from "@/components/meetings/action-list";
import { actionRows } from "@/lib/meetings/action-rows";
import { readActions, readDecisions, readMeetings, readTeam } from "@/lib/meetings/read";
import { MeetingsHeader } from "../header";

async function ActionsPage() {
  const me = await requireAuth(AUTH.GOVERNANCE_MEETINGS_AND_DECISIONS);
  if (!me.service) notFound();
  const zone = timeZoneOf(me);
  const format = me.profile?.dateFormat ?? "dd/mm/yyyy";
  const [actions, decisions, meetings, team] = await Promise.all([
    readActions({ serviceId: me.service.id }),
    readDecisions(me.service.id),
    readMeetings(me.service.id),
    readTeam(),
  ]);
  const rows = actionRows(actions, { today: todayIn(zone), write: (d) => formatDate(d, format, zone), decisions, meetings });

  return (
    <>
      <MeetingsHeader subtitle="What someone said they would do">
        <ActionButton team={team} label="New action" variant="default" />
      </MeetingsHeader>
      <ActionList id="actions" rows={rows} manages />
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <ActionsPage />
    </Suspense>
  );
}
