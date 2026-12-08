import { Suspense } from "react";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth, requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { isIsoDay } from "@/lib/calendar/days";
import { getMyCalendar } from "@/lib/calendar/engine";
import { readPeople } from "@/lib/chat/read";
import { todayIn } from "@/lib/time-zones";
import { PageLoading } from "@/components/app-shell/page-parts";
import { CalendarScreen } from "@/components/calendar/calendar-screen";

// Calendar, the same page for every role (docs/base-calendario.md). Part 1 (Irene, 06/12/2026): the dates of her
// menus, calculated now. Part 2: her appointments and the invitations. ?date=YYYY-MM-DD opens on that day (from Coming up on Home).
async function CalendarPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const me = await requireAuth(AUTH.CALENDAR);
  const { date } = await searchParams;
  const timeZone = timeZoneOf(me);
  const today = todayIn(timeZone);
  const canCreate = hasAuth(me, AUTH.CALENDAR_CREATE);
  // Who she can invite: the people she can chat with. Only read when she can make appointments.
  const [{ entries, failed }, people] = await Promise.all([getMyCalendar(), canCreate ? readPeople() : Promise.resolve([])]);

  return (
    <CalendarScreen
      entries={entries}
      failed={failed}
      today={today}
      start={isIsoDay(date) ? date : today}
      dateFormat={me.profile?.dateFormat ?? "dd/mm/yyyy"}
      timeZone={timeZone}
      canCreate={canCreate}
      people={people}
      serviceName={me.service?.name ?? ""}
    />
  );
}

export default function Page({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <CalendarPage searchParams={searchParams} />
    </Suspense>
  );
}
