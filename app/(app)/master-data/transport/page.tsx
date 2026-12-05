import { Suspense } from "react";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth } from "@/lib/auth/current-user";
import { PageLoading } from "@/components/app-shell/page-parts";
import { TransportScreen } from "@/components/transport/transport-screen";

// Master Data -> Transport: the educator's own vehicles and car seats (docs/base-transport.md; Irene, 05/12/2026). A
// relief educator too: it does not depend on the home (Irene, 04/12/2026). The Service Admin and her coordinators see
// them from her file in The Team, not from this menu entry. The questions are the forms "vehicles" and "car_seats" of
// the service (Master Data -> Forms).
async function MyTransportPage({ searchParams }: { searchParams: Promise<{ open?: string }> }) {
  const me = await requireAuth(AUTH.MASTER_DATA_TRANSPORT);
  const { open } = await searchParams;
  return (
    <TransportScreen
      ownerId={me.id}
      ownerName={me.profile?.fullName ?? ""}
      me={me}
      subtitle="The vehicles you use to take children, and their car seats."
      openId={open}
    />
  );
}

export default function Page({ searchParams }: { searchParams: Promise<{ open?: string }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <MyTransportPage searchParams={searchParams} />
    </Suspense>
  );
}
