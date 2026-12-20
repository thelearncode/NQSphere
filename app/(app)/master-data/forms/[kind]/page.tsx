import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { formKind } from "@/lib/forms/kinds";
import { DEFINITION_COLUMNS, effectiveForm, type DefinitionRow } from "@/lib/forms/read";
import { BackLink, PageLoading, PageTitle } from "@/components/app-shell/page-parts";
import { DesignPage } from "@/components/forms/design-page";
import { FormSheet } from "@/components/forms/form-sheet";
import { BoardPreview } from "@/components/daily-routine/design-preview";

const BACK = { href: "/master-data/forms", label: "Forms" };

// Master Data -> Forms -> one form. With its own copy: the designer. Without: the form it uses, to look at.
async function ServiceFormPage({ params }: { params: Promise<{ kind: string }> }) {
  const { kind: kindKey } = await params;
  const me = await requireAuth(AUTH.MASTER_DATA_FORMS);
  const kind = formKind(kindKey);
  if (!kind || !me.service) notFound();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("form_definitions")
    .select(DEFINITION_COLUMNS)
    .eq("kind", kind.key)
    .eq("service_id", me.service.id)
    .not("content", "is", null)
    .maybeSingle();
  if (error) throw new Error(`Could not read the form: ${error.message}`);
  if (data) return <DesignPage row={data as DefinitionRow} me={me} back={BACK} serviceName={null} />;

  const form = await effectiveForm(kind.key, me.service.id);
  return (
    <>
      <BackLink href={BACK.href} label={BACK.label} />
      <PageTitle title={kind.label} subtitle={`${kind.describes}.`} />
      <p className="mb-4 text-[13px] text-nq-ink2">
        Your service uses the {form.source === "base" ? "NQSphere base" : "Standard design"} of this form, so you can only
        look at it. If you want to change its fields, contact NQSphere to get a copy of the form that you can customise.
      </p>
      {kind.board ? (
        <BoardPreview content={form.content} />
      ) : (
        <FormSheet
          kindKey={kind.key}
          title={kind.sheetTitle}
          subtitle="The questions, without answers."
          content={form.content}
          answers={{}}
          links={{}}
          ctx={{}}
          serviceId={me.service.id}
          canEdit={false}
          preview
          startEditing
          dateFormat={me.profile?.dateFormat ?? "dd/mm/yyyy"}
          timeZone={timeZoneOf(me)}
        />
      )}
    </>
  );
}

export default function Page({ params }: { params: Promise<{ kind: string }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <ServiceFormPage params={params} />
    </Suspense>
  );
}
