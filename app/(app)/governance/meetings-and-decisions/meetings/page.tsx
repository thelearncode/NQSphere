import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import { todayIn } from "@/lib/time-zones";
import { PageLoading } from "@/components/app-shell/page-parts";
import { MeetingButton, MeetingTypesButton } from "@/components/meetings/meeting-form";
import { MeetingList, type MeetingRow } from "@/components/meetings/meeting-list";
import { readActions, readDecisions, readItemTexts, readMeetings, readOfficeAddress, readStandardItems, readTeam } from "@/lib/meetings/read";
import { MEETING_KINDS } from "@/lib/meetings/types";
import { MeetingsHeader } from "../header";

async function MeetingsPage() {
  const me = await requireAuth(AUTH.GOVERNANCE_MEETINGS_AND_DECISIONS);
  if (!me.service) notFound();
  const zone = timeZoneOf(me);
  const today = todayIn(zone);
  const format = me.profile?.dateFormat ?? "dd/mm/yyyy";
  const [meetings, texts, decisions, actions, team, standard, office] = await Promise.all([
    readMeetings(me.service.id),
    readItemTexts(me.service.id),
    readDecisions(me.service.id),
    readActions({ serviceId: me.service.id }),
    readTeam(),
    readStandardItems(me.service.id),
    readOfficeAddress(me.service.id),
  ]);

  const rows: MeetingRow[] = meetings.map((m) => ({
    id: m.id,
    date: m.heldOn,
    dateText: formatDate(m.heldOn, format, zone),
    title: m.title,
    kind: MEETING_KINDS[m.kind],
    status:
      m.status === "shared"
        ? { label: "Minutes shared", tone: "ok" }
        : m.heldOn < today || m.status === "minutes"
          ? { label: "Minutes to finish", tone: "warn" }
          : !m.invitedAt
            ? { label: "Not sent", tone: "warn" }
            : { label: "Agenda", tone: "accent" },
    decisions: decisions.filter((d) => d.saved && d.meetingId === m.id).length,
    open: actions.filter((a) => a.meetingId === m.id && !a.doneAt).length,
    confidential: m.confidential,
    also: [texts.get(m.id), m.place, ...m.additions.map((a) => a.text)].join(" "),
  }));

  return (
    <>
      <MeetingsHeader subtitle="Agendas and minutes">
        <MeetingTypesButton items={standard} />
        <MeetingButton team={team.filter((p) => p.id !== me.id)} office={office} />
      </MeetingsHeader>
      <MeetingList rows={rows} />
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <MeetingsPage />
    </Suspense>
  );
}
