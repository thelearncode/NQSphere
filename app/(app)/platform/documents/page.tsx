import { Suspense } from "react";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth } from "@/lib/auth/current-user";
import { readTypes, teamRoleOptions } from "@/lib/documents/read";
import { PageLoading, PageTitle } from "@/components/app-shell/page-parts";
import { TypesList } from "@/components/documents/types-list";

// Platform -> Documents (Irene, 05/12/2026: "hay una lista de partida, ya la teníamos en riskcare"): the NQSphere list
// of documents. A service copies it from Master Data -> Documents ("Copy the NQSphere list") and then changes its own
// copy; changing this list later does not change the services. The same screen as the service's "What we ask for".
async function PlatformDocumentsPage() {
  await requireAuth(AUTH.PLATFORM_DOCUMENTS_MANAGE);
  const [types, roles] = await Promise.all([readTypes(null, true), teamRoleOptions()]);
  return (
    <>
      <PageTitle
        title="Documents"
        subtitle="The NQSphere list: what a service usually asks its team for. Each service copies it to start and then changes its own."
      />
      <TypesList scope="base" types={types} roles={roles} canEdit />
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <PlatformDocumentsPage />
    </Suspense>
  );
}
