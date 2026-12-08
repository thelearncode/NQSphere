import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import { hhmm } from "@/lib/calendar/types";
import { BackLink, PageLoading, PageTitle } from "@/components/app-shell/page-parts";
import { MinutesView } from "@/components/meetings/minutes-view";
import { PrintButton } from "@/components/meetings/print";
import { minutesPaper } from "@/lib/meetings/minutes-doc";
import { readSharedMinutes } from "@/lib/meetings/read";
import { timeText, type MinutesDoc } from "@/lib/meetings/types";

// The minutes of a meeting one was invited to, from the Calendar: without the menu Meetings and Decisions (an educator).
// The database only gives them to who was invited, once shared (public.md_minutes_read).
type Props = { params: Promise<{ id: string }> };

async function MinutesPage({ params }: Props) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const me = await requireAuth(AUTH.CALENDAR);
  const m = me.service ? await readSharedMinutes(id) : null;
  if (!me.service || !m) notFound();

  const zone = timeZoneOf(me);
  const format = me.profile?.dateFormat ?? "dd/mm/yyyy";
  const write = (d: string) => formatDate(d, format, zone);
  const doc: MinutesDoc = {
    title: m.title,
    when: [write(m.held_on), timeText(hhmm(m.start_time), hhmm(m.end_time)), m.place].filter(Boolean).join(" · "),
    people: m.people,
    items: m.items.map((i) => ({
      ...i,
      decisions: m.decisions.filter((d) => d.item_id === i.id),
      actions: m.actions.filter((a) => a.item_id === i.id).map((a) => ({ ...a, due: a.due ? write(a.due) : "" })),
    })),
    additions: m.additions.map((a) => ({ ...a, at: write(a.at) })),
    shared: `Shared by ${m.shared_by_name} on ${write(m.shared_at)}`,
  };

  return (
    <>
      <BackLink href="/calendar" label="Calendar" />
      <PageTitle title={doc.title} subtitle={doc.when} />
      <div className="mb-4 flex justify-end">
        <PrintButton doc={minutesPaper(me.service.name, doc, "Minutes")} />
      </div>
      <MinutesView doc={doc} />
    </>
  );
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<PageLoading />}>
      <MinutesPage params={params} />
    </Suspense>
  );
}
