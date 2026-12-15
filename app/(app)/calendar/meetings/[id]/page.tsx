import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import { hhmm } from "@/lib/calendar/types";
import { BackLink, PageLoading, PageTitle } from "@/components/app-shell/page-parts";
import { InviteAgendaBoard } from "@/components/meetings/invite-agenda";
import { MinutesView } from "@/components/meetings/minutes-view";
import { PrintButton } from "@/components/meetings/print";
import { minutesPaper } from "@/lib/meetings/minutes-doc";
import { readInviteAgenda, readSharedMinutes } from "@/lib/meetings/read";
import { timeText, type MinutesDoc } from "@/lib/meetings/types";

// A meeting one was invited to, from the Calendar: without the menu Meetings and Decisions (an educator). First its
// agenda, where the person adds points; once shared, the minutes. The database only gives them to who was invited
// (public.md_agenda_read, public.md_minutes_read).
type Props = { params: Promise<{ id: string }> };

async function InvitedPage({ params }: Props) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const me = await requireAuth(AUTH.CALENDAR);
  if (!me.service) notFound();
  const m = await readSharedMinutes(id);
  const agenda = m ? null : await readInviteAgenda(id);
  if (!m && !agenda) notFound();

  const zone = timeZoneOf(me);
  const format = me.profile?.dateFormat ?? "dd/mm/yyyy";
  const write = (d: string) => formatDate(d, format, zone);
  const head = (m ?? agenda)!;
  const doc: MinutesDoc = {
    title: head.title,
    when: [write(head.held_on), timeText(hhmm(head.start_time), hhmm(head.end_time)), head.place].filter(Boolean).join(" · "),
    people: m ? m.people : agenda!.people.map((p) => ({ ...p, attendance: null })),
    items: m
      ? m.items.map((i) => ({
          ...i,
          decisions: m.decisions.filter((d) => d.item_id === i.id),
          actions: m.actions.filter((a) => a.item_id === i.id).map((a) => ({ ...a, due: a.due ? write(a.due) : "" })),
        }))
      : agenda!.items.map((i) => ({ ...i, notes: "", decisions: [], actions: [] })),
    additions: m ? m.additions.map((a) => ({ ...a, at: write(a.at) })) : [],
    shared: m ? `Shared by ${m.shared_by_name} on ${write(m.shared_at)}` : "",
  };

  return (
    <>
      <BackLink href="/calendar" label="Calendar" />
      <PageTitle title={doc.title} subtitle={doc.when} />
      <div className="mb-4 flex justify-end">
        <PrintButton doc={minutesPaper(me.service.name, doc, m ? "Minutes" : "Agenda")} />
      </div>
      {agenda ? <InviteAgendaBoard meetingId={id} agenda={agenda} /> : <MinutesView doc={doc} />}
    </>
  );
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<PageLoading />}>
      <InvitedPage params={params} />
    </Suspense>
  );
}
