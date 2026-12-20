import { notFound, redirect } from "next/navigation";
import { CornerDownRight } from "lucide-react";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { builtPlanKinds, type PlanKind } from "@/lib/care-plans/kinds";
import { readTemplateRows, standardTemplates, type TemplateRow } from "@/lib/care-plans/template-admin";
import { UUID } from "@/lib/care-plans/read";
import { planApplies } from "@/lib/forms/applies-to";
import { Pill } from "@/components/app-shell/page-parts";
import { ArchiveTemplateButton, DuplicateTemplateButton, EditTemplateButton, OpenTemplateLink } from "@/components/care-plans/template-buttons";
import { TemplateEditor } from "@/components/care-plans/template-editor";
import type { FormsRow } from "@/components/forms/forms-list";
import { ACTIONS_CLASS } from "@/components/forms/row-actions";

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

/** The old page of the list: the templates are rows of the Forms list now (Irene, 19/12/2026). */
export async function TemplatesList({ scope }: { scope: Scope }) {
  await requireAuth(scope === "platform" ? AUTH.PLATFORM_FORMS_MANAGE : AUTH.MASTER_DATA_FORMS);
  return redirect(BASES[scope].back);
}

/** What a template says of itself in "What it describes": which plan it is for and what it starts with. */
function describes(kind: PlanKind, description: string): string {
  const rows = kind.rowsTitle ?? "Risks";
  const what = kind.confidential ? rows : `${rows} and communication plan`;
  return `${what} a new ${planApplies(kind.key)} starts with.${description ? ` ${description}` : ""}`;
}

/**
 * One row of the Forms list for each template of the plans (docs/base-medical-condition.md; Irene, 19/12/2026: "las
 * plantillas en la propia lista de Forms"). The cells have the keys of both lists (Master Data and Platform): form,
 * service, describes, status and the buttons (open / actions). Irene also sees the copy of each service under its base.
 */
export async function templateRows(scope: Scope, serviceId: string | null): Promise<{ rows: FormsRow[]; kinds: { key: string; label: string }[] }> {
  const where = BASES[scope];
  const supabase = await createClient();
  const services = scope === "platform" ? await supabase.from("services").select("id, name").eq("status", "active").order("name") : null;
  const sections = await Promise.all(
    kinds().map(async (kind) => {
      const rows = await readTemplateRows(kind.key);
      const std = standardTemplates(kind.key);
      const keys = [...new Set([...std.map((t) => t.key), ...rows.filter((r) => r.serviceId === null || r.serviceId === serviceId).map((r) => r.key)])];
      const list: FormsRow[] = keys.map((key) => {
        const own = rows.find((r) => r.key === key && r.serviceId === serviceId);
        const base = rows.find((r) => r.key === key && r.serviceId === null);
        const code = std.find((t) => t.key === key);
        const name = own?.name ?? base?.name ?? code?.name ?? key;
        const description = own?.description ?? base?.description ?? code?.description ?? "";
        const source = own ? (scope === "platform" ? "NQSphere base" : "Your service") : base ? "NQSphere base" : "Standard";
        // The service uses the base until it has its own copy; Irene sees the state of her base (none = the code's).
        const st = scope === "service" && !own ? { label: "Uses the NQSphere base", tone: "neutral" as const } : statusOf(own);
        const free = (services?.data ?? []).filter((x) => !rows.some((r) => r.key === key && r.serviceId === x.id)).map((x) => ({ value: x.id as string, label: x.name as string }));
        const text = describes(kind, description);
        const buttons = (
          <span className={ACTIONS_CLASS}>
            <EditTemplateButton kindKey={kind.key} templateKey={key} id={own?.id} editor={where.list} />
            {scope === "platform" && <DuplicateTemplateButton kindKey={kind.key} templateKey={key} name={name} services={free} editor={where.list} />}
            <ArchiveTemplateButton kindKey={kind.key} templateKey={key} archived={own?.status === "archived"} />
          </span>
        );
        return {
          id: `template:${kind.key}:${key}`,
          archived: own?.status === "archived",
          cells: {
            form: { value: name, also: kind.noun, show: <OpenTemplateLink kindKey={kind.key} templateKey={key} id={own?.id} editor={where.list} label={name} /> },
            applies: { value: planApplies(kind.key) },
            service: { value: source, show: <Pill tone={own ? "accent" : "neutral"}>{source}</Pill> },
            describes: { value: text, show: <span className="text-nq-ink2">{text}</span> },
            status: { value: st.label, show: <Pill tone={st.tone}>{st.label}</Pill> },
            actions: { show: buttons },
          },
        };
      });
      const copies: FormsRow[] =
        scope === "platform"
          ? rows
              .filter((r) => r.serviceId !== null)
              .map((r) => {
                const st = statusOf(r);
                const text = describes(kind, r.description);
                return {
                  id: `template-copy:${r.id}`,
                  archived: r.status === "archived",
                  cells: {
                    form: {
                      value: r.name,
                      show: (
                        <span className="inline-flex items-center gap-1.5 text-nq-ink2">
                          <CornerDownRight className="size-4 text-nq-ink3" strokeWidth={1.75} />
                          {r.name}
                        </span>
                      ),
                    },
                    applies: { value: planApplies(kind.key) },
                    service: { value: r.serviceName ?? "Service", show: r.serviceName ?? "Service" },
                    describes: { value: text, show: <span className="text-nq-ink2">{text}</span> },
                    status: { value: st.label, show: <Pill tone={st.tone}>{st.label}</Pill> },
                    actions: {
                      show: r.published === null ? <EditTemplateButton kindKey={kind.key} templateKey={r.key} id={r.id} editor={where.list} /> : <span className="text-[13px] text-nq-ink3">The service edits it</span>,
                    },
                  },
                };
              })
          : [];
      return [...list, ...copies];
    }),
  );
  return { rows: sections.flat(), kinds: kinds().map((k) => ({ key: k.key, label: k.noun })) };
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
      backHref={where.back}
      backLabel="Forms"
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
