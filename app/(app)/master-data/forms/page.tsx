import { Suspense } from "react";
import Link from "next/link";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { FORM_KINDS } from "@/lib/forms/kinds";
import { designStatus } from "@/lib/forms/status";
import { PageLoading, PageTitle, Pill } from "@/components/app-shell/page-parts";
import { archiveBlock, formApplies } from "@/lib/forms/applies-to";
import { ArchiveBlocked, EditFormLink } from "@/components/forms/row-actions";
import { DataList } from "@/components/list/data-list";
import { NewTemplateButton } from "@/components/care-plans/template-buttons";
import { templateRows } from "@/components/care-plans/templates-page";

// Master Data -> Forms (the service): the questions each screen asks in this service. With its own copy (given by
// NQSphere) the service changes it and publishes it; without one, it uses the base (docs/base-formularios.md).
async function ServiceFormsPage() {
  const me = await requireAuth(AUTH.MASTER_DATA_FORMS);
  const serviceId = me.service?.id ?? "";
  const supabase = await createClient();
  // RLS: the bases, and this service's copies once published.
  const { data, error } = await supabase
    .from("form_definitions")
    .select("kind, service_id, content, draft, version")
    .or(`service_id.is.null,service_id.eq.${serviceId}`)
    .not("content", "is", null);
  if (error) throw new Error(`Could not read the forms: ${error.message}`);
  // The templates of the plans of the child are rows of this list too (Irene, 19/12/2026).
  const templates = await templateRows("service", serviceId);

  return (
    <>
      <PageTitle title="Forms" subtitle="The questions each screen asks in your service." />
      <div className="mb-3 flex justify-end">
        <NewTemplateButton kinds={templates.kinds} editor="/master-data/forms/templates" />
      </div>
      <DataList
        id="forms"
        noun={["form", "forms"]}
        empty="No forms yet."
        columns={[
          { key: "form", label: "Form" },
          { key: "applies", label: "Applies to" },
          { key: "describes", label: "What it describes" },
          { key: "status", label: "Status" },
          { key: "actions", label: "", align: "right" },
        ]}
        rows={[...FORM_KINDS.map((kind) => {
          const own = data.find((r) => r.kind === kind.key && r.service_id === serviceId);
          const base = data.find((r) => r.kind === kind.key && r.service_id === null);
          const st = own
            ? designStatus(own)
            : { label: base ? "Uses the NQSphere base" : "Uses the Standard design", tone: "neutral" as const };
          const href = `/master-data/forms/${kind.key}`;
          return {
            id: kind.key,
            cells: {
              form: {
                value: kind.label,
                show: (
                  <Link href={href} className="block font-medium">
                    {kind.label}
                  </Link>
                ),
              },
              applies: { value: formApplies(kind.key) },
              describes: { value: kind.describes, show: <span className="text-nq-ink2">{kind.describes}</span> },
              status: { value: st.label, show: <Pill tone={st.tone}>{st.label}</Pill> },
              actions: {
                show: (
                  <span className="inline-flex flex-wrap items-center justify-end gap-2">
                    <EditFormLink href={href} label={kind.label} />
                    <ArchiveBlocked reason={archiveBlock(kind.key)} />
                  </span>
                ),
              },
            },
          };
        }), ...templates.rows]}
      />
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <ServiceFormsPage />
    </Suspense>
  );
}
