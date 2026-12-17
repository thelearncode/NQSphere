import { Suspense } from "react";
import { PageLoading } from "@/components/app-shell/page-parts";
import { TemplatesList } from "@/components/care-plans/templates-page";

// platform/forms/templates: the templates of the plans of the child (docs/base-medical-condition.md).
export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <TemplatesList scope="platform" />
    </Suspense>
  );
}
