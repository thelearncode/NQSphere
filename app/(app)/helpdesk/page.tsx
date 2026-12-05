import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { getCurrentUser, hasAuth, timeZoneOf } from "@/lib/auth/current-user";
import { PageLoading, PageTitle } from "@/components/app-shell/page-parts";
import { FormError } from "@/components/app-shell/form-parts";
import { HelpdeskScreen } from "@/components/helpdesk/helpdesk-screen";
import { readFamilies, readList, readRoles, readTypes } from "@/lib/helpdesk/read";
import { NEW_APP_PROBLEM } from "@/lib/helpdesk/types";

type Search = { view?: string; side?: string; new?: string };

// Communications -> Helpdesk (docs/base-helpdesk.md, decided by Irene on 05/12/2026). One screen for every role:
// COMMUNICATION.HELPDESK asks and, if tickets reach her, handles; COMMUNICATION.HELPDESK.ALL sees every ticket of the
// service and changes the types; PLATFORM.HELPDESK.SUPPORT (the master admin) answers the tickets sent to NQSphere.
async function HelpdeskPage({ searchParams }: { searchParams: Promise<Search> }) {
  const me = await getCurrentUser();
  if (!me) redirect("/auth/login");
  const support = hasAuth(me, AUTH.PLATFORM_HELPDESK_SUPPORT);
  if (!support && !hasAuth(me, AUTH.COMMUNICATION_HELPDESK)) notFound();
  const seesAll = hasAuth(me, AUTH.COMMUNICATION_HELPDESK_ALL);
  const inService = !support && me.service !== null;

  const [list, types, families, roles, search] = await Promise.all([
    readList(),
    inService ? readTypes() : Promise.resolve({ ok: true as const, data: [] }),
    inService ? readFamilies() : Promise.resolve([]),
    seesAll ? readRoles() : Promise.resolve([]),
    searchParams,
  ]);
  if (!list.ok || !types.ok) {
    return (
      <>
        <PageTitle title="Helpdesk" />
        <FormError message={!list.ok ? list.error : !types.ok ? types.error : null} />
      </>
    );
  }

  // Coordinators handle the tickets of their educators: they have "To handle" even before the first one arrives.
  const handles =
    support || seesAll || me.roles.includes("Coordinator") || list.data.some((r) => r.access !== "requester");
  const view = search.view === "handle" || search.view === "all" || search.view === "asked" ? search.view : null;
  return (
    <HelpdeskScreen
      rows={list.data}
      types={types.data}
      roles={roles}
      families={families}
      serviceId={inService ? me.service!.id : null}
      handles={handles}
      seesAll={seesAll}
      support={support}
      isParent={me.roles.includes("Parent")}
      dates={{ dateFormat: me.profile?.dateFormat ?? "dd/mm/yyyy", timeZone: timeZoneOf(me) }}
      initial={{
        view: view === "all" && !seesAll && !support ? null : view,
        side: search.side === "resolved" ? "resolved" : "open",
        openNew: Boolean(search.new),
        appProblem: search.new === NEW_APP_PROBLEM,
      }}
    />
  );
}

export default function Page({ searchParams }: { searchParams: Promise<Search> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <HelpdeskPage searchParams={searchParams} />
    </Suspense>
  );
}
