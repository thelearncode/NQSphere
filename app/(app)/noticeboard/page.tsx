import { Suspense } from "react";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { todayIn } from "@/lib/time-zones";
import { PageLoading } from "@/components/app-shell/page-parts";
import { Board } from "@/components/noticeboard/board";
import { WaitingPanel } from "@/components/noticeboard/waiting-panel";
import { readFeed, readWaiting, readWriter } from "@/lib/noticeboard/read";
import { FEED_FILTERS, type FeedFilter } from "@/lib/noticeboard/types";

// Communications -> Noticeboard (News in the bar): the Board (docs/base-updates.md). Private to each service: what the
// service, coordinators and educators tell their people. Who writes also has Sent (/noticeboard/sent).
async function NoticeboardPage({ searchParams }: { searchParams: Promise<{ f?: string; q?: string }> }) {
  const me = await requireAuth(AUTH.COMMUNICATION_NOTICEBOARD);
  const { f, q } = await searchParams;
  const filter: FeedFilter = FEED_FILTERS.some((x) => x.key === f) ? (f as FeedFilter) : "all";
  const search = typeof q === "string" ? q.slice(0, 100) : "";
  const timeZone = timeZoneOf(me);
  const today = todayIn(timeZone);
  const dates = { dateFormat: me.profile?.dateFormat ?? "dd/mm/yyyy", timeZone, today } as const;
  const [page, waiting, writer] = await Promise.all([
    readFeed(me, today, { filter, q: search, before: null }),
    readWaiting(me),
    readWriter(me),
  ]);
  return (
    <Board
      page={page}
      filter={filter}
      q={search}
      dates={dates}
      serviceName={me.service?.name ?? ""}
      myName={me.profile?.fullName ?? ""}
      writer={writer}
      aside={<WaitingPanel {...waiting} dates={dates} />}
    />
  );
}

export default function Page({ searchParams }: { searchParams: Promise<{ f?: string; q?: string }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <NoticeboardPage searchParams={searchParams} />
    </Suspense>
  );
}
