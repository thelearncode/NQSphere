import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { getCurrentUser, hasAuth, timeZoneOf } from "@/lib/auth/current-user";
import { PageLoading, PageTitle } from "@/components/app-shell/page-parts";
import { FormError } from "@/components/app-shell/form-parts";
import { TicketScreen } from "@/components/helpdesk/ticket-screen";
import { findTicket, readCandidates, readTicket } from "@/lib/helpdesk/read";

// One ticket, on its own page (Irene, 05/12/2026: "Página propia"): /helpdesk/HD-0028 in a service; NQSphere support,
// who sees every service, opens it by its id. To do, the bell and the emails link here.
async function TicketPage({ params }: { params: Promise<{ ref: string }> }) {
  const me = await getCurrentUser();
  if (!me) redirect("/auth/login");
  if (!hasAuth(me, AUTH.PLATFORM_HELPDESK_SUPPORT) && !hasAuth(me, AUTH.COMMUNICATION_HELPDESK)) notFound();
  const { ref } = await params;

  const found = await findTicket(decodeURIComponent(ref));
  if (!found.ok) {
    return (
      <>
        <PageTitle title="Helpdesk" />
        <FormError message={found.error} />
      </>
    );
  }
  if (!found.data) notFound();
  const ticket = await readTicket(found.data);
  if (!ticket.ok) {
    return (
      <>
        <PageTitle title="Helpdesk" />
        <FormError message={ticket.error} />
      </>
    );
  }
  if (!ticket.data) notFound();
  const candidates = ticket.data.access === "requester" ? [] : await readCandidates(ticket.data.id);

  return (
    <TicketScreen
      ticket={ticket.data}
      candidates={candidates}
      myId={me.id}
      dates={{ dateFormat: me.profile?.dateFormat ?? "dd/mm/yyyy", timeZone: timeZoneOf(me) }}
    />
  );
}

export default function Page({ params }: { params: Promise<{ ref: string }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <TicketPage params={params} />
    </Suspense>
  );
}
