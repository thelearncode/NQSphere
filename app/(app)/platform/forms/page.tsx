import { Suspense } from "react";
import Link from "next/link";
import { CornerDownRight, Info } from "lucide-react";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { FORM_KINDS } from "@/lib/forms/kinds";
import { designStatus } from "@/lib/forms/status";
import { PageLoading, PageTitle, Pill } from "@/components/app-shell/page-parts";
import { DataList, type ListRow } from "@/components/list/data-list";
import { CreateBaseButton, DeleteUnpublishedButton, DuplicateButton } from "@/components/forms/form-list-actions";

type Row = {
  id: string;
  kind: string;
  service_id: string | null;
  content: unknown;
  draft: unknown;
  version: number;
  services: { name: string } | null;
};

/** What the Whose column says of the base design (the copies say the name of their service). */
const BASE = "NQSphere base";

// Platform -> Forms (Irene): one line per kind of record that has a form, with its base and, under it, the copies of
// the services. Irene sees the questions only, never what a service fills in (docs/base-formularios.md).
async function PlatformFormsPage() {
  await requireAuth(AUTH.PLATFORM_FORMS_MANAGE);
  const supabase = await createClient();
  const [defs, services] = await Promise.all([
    supabase.from("form_definitions").select("id, kind, service_id, content, draft, version, services(name)"),
    supabase.from("services").select("id, name").eq("status", "active").order("name"),
  ]);
  if (defs.error) throw new Error(`Could not read the forms: ${defs.error.message}`);
  if (services.error) throw new Error(`Could not read the services: ${services.error.message}`);
  const rows = defs.data as unknown as Row[];

  return (
    <>
      <PageTitle
        title="Forms"
        subtitle="The questions each screen asks. You design the base; a service can get its own copy and adapt it."
      />
      <p className="mb-3 text-[13px]">
        <Link href="/platform/forms/templates" className="text-nq-acc">
          Plan templates
        </Link>
        <span className="text-nq-ink3"> · the base templates of the plans of the child</span>
      </p>
      <DataList
        id="forms"
        noun={["design", "designs"]}
        empty="No forms yet."
        columns={[
          { key: "form", label: "Form" },
          { key: "service", label: "Whose" },
          { key: "describes", label: "What it describes" },
          { key: "status", label: "Status" },
          { key: "actions", label: "", align: "right" },
        ]}
        rows={FORM_KINDS.flatMap((kind): ListRow[] => {
          const base = rows.find((r) => r.kind === kind.key && r.service_id === null);
          const copies = rows
            .filter((r) => r.kind === kind.key && r.service_id !== null)
            .sort((a, b) => (a.services?.name ?? "").localeCompare(b.services?.name ?? ""));
          const withCopy = new Set(copies.map((c) => c.service_id));
          const free = services.data.filter((s) => !withCopy.has(s.id)).map((s) => ({ value: s.id, label: s.name }));
          const st = base ? designStatus(base) : { label: "Not started · services use the Standard design", tone: "neutral" as const };
          const describes = { value: kind.describes, show: <span className="text-nq-ink2">{kind.describes}</span> };
          const baseRow: ListRow = {
            id: kind.key,
            cells: {
              form: {
                value: kind.label,
                show: <span className="font-medium">{base ? <Link href={`/platform/forms/${base.id}`}>{kind.label}</Link> : kind.label}</span>,
              },
              service: { value: BASE, show: <Pill tone="accent">{BASE}</Pill> },
              describes,
              status: { value: st.label, show: <Pill tone={st.tone}>{st.label}</Pill> },
              actions: {
                show: (
                  <span className="inline-flex items-center gap-2 whitespace-nowrap">
                    {base ? (
                      <Link
                        href={`/platform/forms/${base.id}`}
                        className="rounded-md border border-input px-3 py-1 text-[13px] shadow-sm hover:bg-nq-hover"
                      >
                        Edit
                      </Link>
                    ) : (
                      <CreateBaseButton kindKey={kind.key} />
                    )}
                    <DuplicateButton kindKey={kind.key} kindLabel={kind.label} services={free} />
                    {base && base.content === null && <DeleteUnpublishedButton id={base.id} what={`The base of ${kind.label}`} />}
                  </span>
                ),
              },
            },
          };
          return [
            baseRow,
            ...copies.map((c): ListRow => {
              const cs = designStatus(c);
              const name = c.services?.name ?? "Service";
              return {
                id: c.id,
                cells: {
                  form: {
                    value: kind.label,
                    show: (
                      <span className="inline-flex items-center gap-1.5 text-nq-ink2">
                        <CornerDownRight className="size-4 text-nq-ink3" strokeWidth={1.75} />
                        {kind.label}
                      </span>
                    ),
                  },
                  service: { value: name, show: name },
                  describes,
                  status: { value: cs.label, show: <Pill tone={cs.tone}>{cs.label}</Pill> },
                  actions: {
                    show:
                      c.content === null ? (
                        <span className="inline-flex items-center gap-2 whitespace-nowrap text-[13px]">
                          <Link href={`/platform/forms/${c.id}`} className="rounded-md border border-input px-3 py-1 shadow-sm hover:bg-nq-hover">
                            Edit
                          </Link>
                          <DeleteUnpublishedButton id={c.id} what={`The copy of ${name}`} />
                        </span>
                      ) : (
                        <Link href={`/platform/forms/${c.id}`} className="whitespace-nowrap text-[13px] text-nq-ink3 hover:text-nq-ink2">
                          The service edits it
                        </Link>
                      ),
                  },
                },
              };
            }),
          ];
        })}
      />
      <p className="mt-3.5 flex items-start gap-2 text-[13px] text-nq-ink3">
        <Info className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
        A service without its own copy uses the published base; with no base published, the Standard design. You never
        see what a service fills in: only the questions.
      </p>
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <PlatformFormsPage />
    </Suspense>
  );
}
