import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { PlanKindKey } from "@/lib/care-plans/kinds";
import { cleanRows, STANDARD, type TemplateRows } from "@/lib/care-plans/templates";

// The templates of the plans as the people who manage them see them (docs/base-medical-condition.md, "El modelo", B;
// Irene, 16/12/2026): Irene's base and the copy of each service, with the cycle of the forms: base -> Duplicate for a
// service -> Publish. The Service Admin also creates new templates. Table care_templates.

export type TemplateRow = {
  id: string;
  serviceId: string | null;
  serviceName: string | null;
  kind: PlanKindKey;
  key: string;
  name: string;
  description: string;
  status: "active" | "archived";
  published: TemplateRows | null;
  draft: TemplateRows | null;
  version: number;
  publishedAt: string | null;
};

const MISSING = "The templates are not set up yet: the database update is missing.";

type Raw = {
  id: string;
  service_id: string | null;
  plan_kind: PlanKindKey;
  key: string;
  name: string;
  description: string | null;
  status: "active" | "archived";
  content: unknown;
  draft: unknown;
  version: number;
  published_at: string | null;
  services: { name: string } | null;
};

/** Every row of care_templates the person sees (RLS): Irene all of them, a service its own and the base. */
export async function readTemplateRows(kind: PlanKindKey): Promise<TemplateRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("care_templates")
    .select("id, service_id, plan_kind, key, name, description, status, content, draft, version, published_at, services(name)")
    .eq("plan_kind", kind);
  if (error) {
    if (error.code === "42P01" || error.code === "PGRST205") return [];
    throw new Error(`Could not read the templates: ${error.message}`);
  }
  return (data as unknown as Raw[]).map((r) => ({
    id: r.id,
    serviceId: r.service_id,
    serviceName: r.services?.name ?? null,
    kind: r.plan_kind,
    key: r.key,
    name: r.name,
    description: r.description ?? "",
    status: r.status,
    published: r.content === null ? null : cleanRows(r.content),
    draft: r.draft === null ? null : cleanRows(r.draft),
    version: r.version,
    publishedAt: r.published_at,
  }));
}

export const standardTemplates = (kind: PlanKindKey) => STANDARD[kind] ?? [];

export const NOT_SET_UP_TEMPLATES = MISSING;

export const rowCounts = (r: TemplateRows | null, rows = "risks") => (r ? `${r.comm.length} lines · ${r.risks.length} ${rows}` : "—");
