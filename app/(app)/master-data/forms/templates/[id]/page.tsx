import { Suspense } from "react";
import { PageLoading } from "@/components/app-shell/page-parts";
import { TemplateEdit } from "@/components/care-plans/templates-page";

// master-data/forms/templates: one template of the plans of the child.
export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <TemplateEdit scope="service" params={params} />
    </Suspense>
  );
}
