import { Suspense } from "react";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth } from "@/lib/auth/current-user";
import { readContacts } from "@/lib/children/read";
import { PageLoading, PageTitle } from "@/components/app-shell/page-parts";
import { ParentsScreen } from "@/components/children/parents-screen";

// Master Data -> Parents (docs/base-ninos-padres.md, Irene, 05/12/2026): the adults of the children each person sees.
// No "Add": an adult is added from a child.
async function ParentsPage() {
  const me = await requireAuth(AUTH.MASTER_DATA_PARENTS);
  const rows = await readContacts(me);
  return (
    <>
      <PageTitle title="Parents" subtitle="The adults of the children: parents, guardians and the other contacts." />
      <ParentsScreen rows={rows} />
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <ParentsPage />
    </Suspense>
  );
}
