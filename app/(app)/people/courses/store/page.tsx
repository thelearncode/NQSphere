import { Suspense } from "react";
import Link from "next/link";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth, requireAuth } from "@/lib/auth/current-user";
import { BackLink, PageLoading, PageTitle, Panel } from "@/components/app-shell/page-parts";
import { StoreCards } from "@/components/courses/store/store-cards";
import { readStore } from "@/lib/courses/store-read";

// People -> Courses -> Course store (docs/base-cursos.md, "La tienda"): only the admin of the service sees what NQSphere
// offers and buys it for the team (Irene, 08/12/2026). What was charged is in Billing (docs/base-facturacion.md).
async function Store() {
  const me = await requireAuth(AUTH.PEOPLE_COURSES_BUY);
  const items = await readStore();
  return (
    <>
      <BackLink href="/people/courses" label="Courses" />
      <PageTitle title="Course store" subtitle="Courses made by NQSphere. Once you buy one, your team has it in Courses." />
      {items === null || items.length === 0 ? (
        <Panel>
          <p className="text-sm text-nq-ink2">
            {items === null ? "The store is not ready yet: run its SQL in Supabase." : "There are no courses in the store yet."}
          </p>
        </Panel>
      ) : (
        <StoreCards items={items} />
      )}
      {hasAuth(me, AUTH.BILLING_MANAGE) && (
        <p className="mt-6 text-[13px] text-nq-ink2">
          What was charged to your service is in{" "}
          <Link href="/billing" className="text-nq-acc hover:underline">
            Billing
          </Link>
          .
        </p>
      )}
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <Store />
    </Suspense>
  );
}
