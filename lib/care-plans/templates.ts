import "server-only";
import { createClient } from "@/lib/supabase/server";
import { MEDICAL_CONDITION_SEEDS } from "@/lib/care-plans/template-seed";
import { SUPPORT_SEEDS } from "@/lib/care-plans/support-seed";
import { COURT_ORDER_SEEDS } from "@/lib/care-plans/court-order-seed";
import type { PlanKindKey } from "@/lib/care-plans/kinds";
import { splitRisk } from "@/lib/forms/risk-matrix";

// The templates of a plan (docs/base-medical-condition.md, "El modelo", B; Irene, 16/12/2026): Allergy, Asthma, Diabetes,
// Epilepsy and General, each with its communication plan and its risk minimisation plan. A plan starts from one (or from
// none: "Blank") and keeps its own copy. Table care_templates: the base of Irene (service_id null) and the copy of each
// service, the same cycle as every form (base -> Duplicate for a service -> Publish). Until Irene publishes anything, the
// templates of the code are used (the "Standard" design of the forms engine works the same way).

export type TemplateRows = {
  comm: { who: string; will: string }[];
  /** `level`: where the row starts in the ACECQA matrix ("consequence.likelihood", for example "major.unlikely"); the plan changes it. */
  risks: { risk: string; strategy: string; who: string; level?: string }[];
};

export type PlanTemplate = TemplateRows & {
  key: string;
  name: string;
  description: string;
  /** own: the service's copy; base: Irene's; standard: the code's. */
  source: "own" | "base" | "standard";
};

export const STANDARD: Partial<Record<PlanKindKey, PlanTemplate[]>> = {
  medical_condition: MEDICAL_CONDITION_SEEDS.map((s) => ({ ...s, source: "standard" as const })),
  support: SUPPORT_SEEDS.map((s) => ({ ...s, source: "standard" as const })),
  court_order: COURT_ORDER_SEEDS.map((s) => ({ ...s, source: "standard" as const })),
};

export const cleanRows = (raw: unknown): TemplateRows => {
  const r = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
  const list = (v: unknown, keys: string[]) =>
    (Array.isArray(v) ? v : [])
      .filter((x): x is Record<string, unknown> => typeof x === "object" && x !== null)
      .map((x) => Object.fromEntries(keys.map((k) => [k, typeof x[k] === "string" ? (x[k] as string) : ""])));
  return {
    comm: list(r.comm, ["who", "will"]) as TemplateRows["comm"],
    // The starting level is kept only if it is a square of the matrix; a template saved without one stays without.
    risks: (list(r.risks, ["risk", "strategy", "who", "level"]) as Record<string, string>[]).map(({ level, ...row }) =>
      splitRisk(level) ? { ...row, level } : row,
    ) as TemplateRows["risks"],
  };
};

/** The templates a person of this service can choose: the service's own published copy, else Irene's published one, else the code's. */
export async function templatesFor(kind: PlanKindKey, serviceId: string): Promise<PlanTemplate[]> {
  const standard = STANDARD[kind] ?? [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("care_templates")
    .select("service_id, key, name, description, content, status")
    .eq("plan_kind", kind)
    .or(`service_id.is.null,service_id.eq.${serviceId}`)
    .not("content", "is", null);
  // Not set up yet (the table is missing): the templates of the code.
  if (error) return standard;
  const byKey = new Map<string, PlanTemplate>(standard.map((t) => [t.key, t]));
  const rows = data as { service_id: string | null; key: string; name: string; description: string | null; content: unknown; status: string }[];
  for (const r of rows.filter((x) => x.service_id === null)) {
    if (r.status === "archived") byKey.delete(r.key);
    else byKey.set(r.key, { key: r.key, name: r.name, description: r.description ?? "", source: "base", ...cleanRows(r.content) });
  }
  for (const r of rows.filter((x) => x.service_id !== null)) {
    if (r.status === "archived") byKey.delete(r.key);
    else byKey.set(r.key, { key: r.key, name: r.name, description: r.description ?? "", source: "own", ...cleanRows(r.content) });
  }
  return [...byKey.values()];
}

export async function templateOf(kind: PlanKindKey, serviceId: string, key: string): Promise<PlanTemplate | null> {
  return (await templatesFor(kind, serviceId)).find((t) => t.key === key) ?? null;
}
