import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { builtPlanKinds, type PlanKind } from "@/lib/care-plans/kinds";
import { readTemplateRows, rowCounts, standardTemplates, type TemplateRow } from "@/lib/care-plans/template-admin";
import { UUID } from "@/lib/care-plans/read";
import { PageTitle, Pill, SectionLabel } from "@/components/app-shell/page-parts";
import { ArchiveTemplateButton, DuplicateTemplateButton, EditTemplateButton, NewTemplateButton } from "@/components/care-plans/template-buttons";
import { TemplateEditor } from "@/components/care-plans/template-editor";
import { DataList, type ListRow } from "@/components/list/data-list";

// The templates of the plans (docs/base-medical-condition.md, "El modelo", B; mockups #templates, #template, #platform):
// the same two screens for the service (Master Data -> Forms -> Plan templates) and for Irene (Platform -> Forms -> Plan
// templates). Irene writes the base and duplicates it for a service; the Service Admin changes its own copy, creates new
// templates, publishes and archives them.

type Scope = "service" | "platform";

const BASES: Record<Scope, { list: string; back: string; label: string }> = {
  service: { list: "/master-data/forms/templates", back: "/master-data/forms", label: "Forms" },
  platform: { list: "/platform/forms/templates", back: "/platform/forms", label: "Forms" },
};

const kinds = () => builtPlanKinds().filter((k) => k.templates);

function statusOf(own: TemplateRow | undefined): { label: string; tone: "neutral" | "ok" | "warn" } {
  if (!own) return { label: "Published", tone: "ok" };
  if (own.status === "archived") return { label: "Archived", tone: "neutral" };
  if (own.published && own.draft) return { label: "Published · changes not published", tone: "warn" };
  if (own.published) return { label: "Published", tone: "ok" };
  return { label: "Draft · not published", tone: "warn" };
}

export async function TemplatesList({ scope }: { scope: Scope }) {
  const me = await requireAuth(scope === "platform" ? AUTH.PLATFORM_FORMS_MANAGE : AUTH.MASTER_DATA_FORMS);
  const where = BASES[scope];
  const serviceId = scope === "platform" ? null : (me.service?.id ?? "");
  const supabase = await createClient();
  const services = scope === "platform" ? await supabase.from("services").select("id, name").eq("status", "active").order("name") : null;

  const sections = await Promise.all(
    kinds().map(async (kind) => {
      const rows = await readTemplateRows(kind.key);
      const std = standardTemplates(kind.key);
      // How many plans of the service started from each one (the platform does not read the plans of a service).
      const used = new Map<string, number>();
      if (scope !== "platform") {
        const { data } = await supabase.from("care_plans").select("template_key").eq("kind", kind.key).neq("status", "archived");
        for (const p of (data ?? []) as { template_key: string | null }[]) if (p.template_key) used.set(p.template_key, (used.get(p.template_key) ?? 0) + 1);
      }
      const keys = [...new Set([...std.map((t) => t.key), ...rows.filter((r) => r.serviceId === null || r.serviceId === serviceId).map((r) => r.key)])];
      const list: ListRow[] = keys.map((key) => {
        const own = rows.find((r) => r.key === key && r.serviceId === serviceId);
        const base = rows.find((r) => r.key === key && r.serviceId === null);
        const code = std.find((t) => t.key === key);
        const name = own?.name ?? base?.name ?? code?.name ?? key;
        const description = own?.description ?? base?.description ?? code?.description ?? "";
        const source = own ? (scope === "platform" ? "NQSphere base" : "Your service") : base ? "NQSphere base" : "Standard";
        const st = statusOf(own);
        const content = own ? (own.draft ?? own.published) : base ? base.published : code ? { comm: code.comm, risks: code.risks } : null;
        const free = (services?.data ?? []).filter((s) => !rows.some((r) => r.key === key && r.serviceId === s.id)).map((s) => ({ value: s.id as string, label: s.name as string }));
        return {
          id: key,
          cells: {
            name: { value: name, also: description, show: <span><span className="font-medium">{name}</span><span className="block text-xs text-nq-ink3">{description}</span></span> },
            source: { value: source, show: <Pill tone={own ? "accent" : "neutral"}>{source}</Pill> },
            status: { value: st.label, show: <Pill tone={st.tone}>{st.label}</Pill> },
            content: { value: rowCounts(content, kind.rowsTitle?.toLowerCase()) },
            used: { value: used.get(key) ?? 0 },
            actions: {
              show: (
                <span className="inline-flex flex-wrap items-center justify-end gap-2">
                  <EditTemplateButton kindKey={kind.key} templateKey={key} id={own?.id} editor={where.list} />
                  {scope === "platform" && <DuplicateTemplateButton kindKey={kind.key} templateKey={key} name={name} services={free} editor={where.list} />}
                  <ArchiveTemplateButton kindKey={kind.key} templateKey={key} archived={own?.status === "archived"} />
                </span>
              ),
            },
          },
        };
      });
      const copies: ListRow[] =
        scope === "platform"
          ? rows
              .filter((r) => r.serviceId !== null)
              .map((r) => {
                const st = statusOf(r);
                return {
                  id: r.id,
                  cells: {
                    name: { value: r.name, show: <span className="font-medium">{r.name}</span> },
                    service: { value: r.serviceName ?? "Service", show: r.serviceName ?? "Service" },
                    status: { value: st.label, show: <Pill tone={st.tone}>{st.label}</Pill> },
                    content: { value: rowCounts(r.draft ?? r.published, kind.rowsTitle?.toLowerCase()) },
                    actions: {
                      show: r.published === null ? <EditTemplateButton kindKey={kind.key} templateKey={r.key} id={r.id} editor={where.list} /> : <span className="text-[13px] text-nq-ink3">The service edits it</span>,
                    },
                  },
                };
              })
          : [];
      return { kind, list, copies };
    }),
  );

  return (
    <>
      <PageTitle
        title="Plan templates"
        subtitle={
          scope === "platform"
            ? "The base templates of each plan. You can duplicate one for a service and adapt it."
            : "What a new plan starts from. Change them, create new ones or archive the ones you do not use."
        }
      />
      {sections.map(({ kind, list, copies }) => (
        <div key={kind.key} className="mb-8">
          {/* Not inside SectionLabel (a <p>): the button opens a window with headings and blocks. */}
          <div className="mb-3 flex items-center justify-between">
            <span className="text-[13px] text-nq-ink2">{kind.label}</span>
            <NewTemplateButton kindKey={kind.key} editor={where.list} />
          </div>
          <DataList
            id={`templates-${scope}-${kind.key}`}
            noun={["template", "templates"]}
            empty="No templates."
            columns={[
              { key: "name", label: "Template" },
              { key: "source", label: "Whose" },
              { key: "status", label: "Status" },
              { key: "content", label: "Content" },
              ...(scope === "platform" ? [] : [{ key: "used", label: "Plans", type: "number" as const }]),
              { key: "actions", label: "", align: "right" },
            ]}
            rows={list}
          />
          {scope === "platform" && copies.length > 0 && (
            <div className="mt-4">
              <SectionLabel label="Copies for services" />
              <DataList
                id={`templates-copies-${kind.key}`}
                noun={["copy", "copies"]}
                empty="No copies."
                columns={[
                  { key: "name", label: "Template" },
                  { key: "service", label: "Service" },
                  { key: "status", label: "Status" },
                  { key: "content", label: "Content" },
                  { key: "actions", label: "", align: "right" },
                ]}
                rows={copies}
              />
            </div>
          )}
        </div>
      ))}
    </>
  );
}

export async function TemplateEdit({ scope, params }: { scope: Scope; params: Promise<{ id: string }> }) {
  await requireAuth(scope === "platform" ? AUTH.PLATFORM_FORMS_MANAGE : AUTH.MASTER_DATA_FORMS);
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const where = BASES[scope];
  let found: { kind: PlanKind; row: TemplateRow } | null = null;
  for (const kind of kinds()) {
    const row = (await readTemplateRows(kind.key)).find((r) => r.id === id);
    if (row) found = { kind, row };
  }
  if (!found) notFound();
  const { row } = found;
  const rows = row.draft ?? row.published ?? { comm: [], risks: [] };
  return (
    <TemplateEditor
      key={`${row.id}:${row.version}`}
      id={row.id}
      backHref={where.list}
      backLabel="Plan templates"
      name={row.name}
      description={row.description}
      comm={rows.comm}
      risks={rows.risks}
      rowsTitle={found.kind.rowsTitle}
      noComm={found.kind.confidential}
      published={row.published !== null}
      whose={row.serviceId === null ? "NQSphere base" : (row.serviceName ?? "Your service")}
    />
  );
}
