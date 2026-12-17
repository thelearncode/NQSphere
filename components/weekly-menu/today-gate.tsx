import { AUTH } from "@/lib/auth/codes";
import { getCurrentUser, hasAuth, timeZoneOf } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { todayIn } from "@/lib/time-zones";
import { dayNumber, monthShort } from "@/lib/calendar/days";
import { DAY_NAMES } from "@/lib/weekly-menu/model";
import { readMenuDue } from "@/lib/weekly-menu/today";
import { TodayGateWindow } from "@/components/weekly-menu/today-gate-window";

// The window when the educator comes in and today's menu is not published (decided in riskcare, Irene, 28/11/2026). It
// does not block: she can close it. The frame of the app draws it (app/(app)/layout.tsx), inside <Suspense>.

export async function MenuTodayGate() {
  const me = await getCurrentUser();
  if (!me?.profile || !hasAuth(me, AUTH.CARE_WEEKLY_MENU)) return null;
  const today = todayIn(timeZoneOf(me));
  let day: number | null = null;
  try {
    day = (await readMenuDue(await createClient(), me.id, today))?.today ?? null;
  } catch {
    // A window that is only a reminder never breaks the app (for example, the table is not there yet).
    return null;
  }
  if (!day) return null;
  return <TodayGateWindow seenKey={`nq-menu-today:${me.id}:${today}`} day={`${DAY_NAMES[day - 1]} ${dayNumber(today)} ${monthShort(today)}`} />;
}
