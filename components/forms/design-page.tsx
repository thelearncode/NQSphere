import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth, timeZoneOf, type CurrentUser } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { readContent, typesOf } from "@/lib/forms/content";
import { formKind } from "@/lib/forms/kinds";
import { FIELD_TYPES } from "@/lib/forms/types";
import { mayEditDesign, type DefinitionRow } from "@/lib/forms/read";
import { designStatus } from "@/lib/forms/status";
import { isTeamRole } from "@/lib/people/types";
import { BackLink, Pill } from "@/components/app-shell/page-parts";
import { FormDesigner } from "@/components/forms/form-designer";
import { FormSheet } from "@/components/forms/form-sheet";
import { BoardPreview } from "@/components/daily-routine/design-preview";

/**
 * The page of one design, the same for Irene (Platform -> Forms) and a service (Master Data -> Forms): the designer if
 * this person may change it, otherwise the form to look at (a preview, without answers).
 */
export async function DesignPage({
  row,
  me,
  back,
  serviceName,
}: {
  row: DefinitionRow;
  me: CurrentUser;
  back: { href: string; label: string };
  serviceName: string | null;
}) {
  const kind = formKind(row.kind);
  if (!kind) notFound();
  const published = row.content === null ? null : readContent(kind, row.content);
  const initial = row.draft !== null ? readContent(kind, row.draft) : published ?? kind.seed;
  const canEdit = mayEditDesign(me, row);
  const st = designStatus(row);
  const dateFormat = me.profile?.dateFormat ?? "dd/mm/yyyy";
  const timeZone = timeZoneOf(me);

  let roles: { value: string; label: string }[] = [];
  if (kind.sectionsByRole) {
    const supabase = await createClient();
    const { data } = await supabase.from("roles").select("code, name, scope").eq("scope", "service").order("sort_order");
    roles = (data ?? []).filter(isTeamRole).map((r) => ({ value: r.code, label: r.name }));
  }

  const intro =
    row.service_id === null
      ? "The base: every service without its own copy uses what you publish here."
      : row.content === null
        ? `${serviceName ?? "The service"} keeps using the base until you publish this copy. After that the copy is theirs.`
        : "Your service's form. Changes stay in a draft until you publish them.";

  return (
    <>
      <BackLink href={back.href} label={back.label} />
      <div className="mb-[22px] pr-28">
        <h1 className="flex flex-wrap items-center gap-2.5 text-2xl font-medium">
          {kind.label}
          {serviceName && <Pill tone="accent">{serviceName}</Pill>}
          <Pill tone={st.tone}>{st.label}</Pill>
        </h1>
        <p className="mt-1 text-nq-ink2">{kind.describes}.</p>
      </div>
      {canEdit ? (
        <FormDesigner
          id={row.id}
          initial={initial}
          publishedContent={published}
          hasDraft={row.draft !== null}
          systemKeys={kind.system.map((s) => s.key)}
          alwaysRequired={kind.system.filter((s) => s.alwaysRequired).map((s) => s.key)}
          linked={Object.fromEntries(kind.system.filter((s) => s.linked).map((s) => [s.key, s.linked!]))}
          lockedTypes={[...typesOf(published).keys()]}
          sectionsByRole={Boolean(kind.sectionsByRole)}
          roles={roles}
          sheetTitle={kind.sheetTitle}
          serviceId={row.service_id ?? ""}
          dateFormat={dateFormat}
          timeZone={timeZone}
          intro={intro}
          fieldTypes={
            kind.fieldTypes
              ? [...kind.fieldTypes]
              : kind.plan
                ? undefined
                : FIELD_TYPES.filter((t) => t !== "table")
          }
          fixedSections={kind.fixedSections?.map((f) => ({
            key: f.key,
            help: f.help,
            fieldTypes: [...f.fieldTypes],
            plain: f.plain,
          }))}
          board={kind.board}
          moments={kind.moments ? [...kind.moments] : undefined}
          plan={kind.plan ? { locked: !hasAuth(me, AUTH.PLATFORM_FORMS_MANAGE) } : undefined}
        />
      ) : (
        <>
          <p className="mb-4 text-[13px] text-nq-ink2">
            {row.service_id && row.content !== null && row.service_id !== me.service?.id
              ? "Published: from now on the service changes it. You see the questions only."
              : "You can look at this form, not change it."}
          </p>
          {kind.board ? (
            <BoardPreview content={published ?? initial} />
          ) : (
          <FormSheet
            kindKey={kind.key}
            title={kind.sheetTitle}
            subtitle="The questions, without answers."
            content={published ?? initial}
            answers={{}}
            links={{}}
            ctx={{ roles: roles.map((r) => r.value) }}
            serviceId={row.service_id ?? ""}
            canEdit={false}
            preview
            startEditing
            dateFormat={dateFormat}
            timeZone={timeZone}
          />
          )}
        </>
      )}
    </>
  );
}
