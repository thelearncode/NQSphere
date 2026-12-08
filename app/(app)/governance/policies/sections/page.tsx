import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth } from "@/lib/auth/current-user";
import { BackLink, PageLoading, PageTitle } from "@/components/app-shell/page-parts";
import { SkeletonEditor } from "@/components/policies/skeleton-editor";
import { readPolicies, readSections } from "@/lib/policies/read";

// The skeleton of the service, changed by the service itself: the same screen NQSphere uses to prepare it.
async function SectionsPage() {
  const me = await requireAuth(AUTH.GOVERNANCE_POLICIES_MANAGE);
  if (!me.service) notFound();
  const [sections, openings] = await Promise.all([readSections(me.service.id), readPolicies(me.service.id, "opening")]);
  return (
    <>
      <BackLink href="/governance/policies" label="Policies" />
      <PageTitle title="Sections" subtitle="What every policy of the service has, and the pages that open the manual." />
      <SkeletonEditor
        serviceId={me.service.id}
        sections={sections}
        openings={openings.filter((o) => !o.archived).map((o) => ({ id: o.id, title: o.title }))}
      />
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <SectionsPage />
    </Suspense>
  );
}
