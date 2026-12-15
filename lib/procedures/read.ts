import "server-only";
import { createClient } from "@/lib/supabase/server";
import { cleanContent, type Content } from "@/lib/procedures/types";

// Reading Procedures (docs/base-procedimientos.md). Everything with the person's session: RLS decides what each one sees
// (who manages: every published version of the service; the others: published ones that have one of their roles). A
// draft is read only by its side: NQSphere's by NQSphere, the service's by who manages it (Irene, 13/12/2026: "mis
// drafts son míos, hasta que no publico el servicio no lo ve").

export type ProcedureVersion = {
  id: string;
  /** null while it is a draft. */
  version: number | null;
  title: string;
  area: string;
  content: Content;
  note: string;
  publishedAt: string | null;
  /** Who sees it once published; only in a draft of NQSphere. */
  roles: string[] | null;
  byName: string;
  createdAt: string;
};

export type Procedure = {
  id: string;
  /** The key of the guide of the app; null for one the service wrote. */
  appKey: string | null;
  title: string;
  area: string;
  /** Role codes that see it. */
  roles: string[];
  reviewDate: string | null;
  archived: boolean;
  versions: ProcedureVersion[];
};

/** The draft, and the last published version. */
export function standing(p: Procedure | null | undefined) {
  const published = (p?.versions ?? [])
    .filter((v) => v.publishedAt !== null)
    .sort((a, b) => (b.version ?? 0) - (a.version ?? 0));
  return { published: published[0] ?? null, history: published, draft: p?.versions.find((v) => v.publishedAt === null) ?? null };
}

export async function readProcedures(serviceId: string): Promise<Procedure[]> {
  const supabase = await createClient();
  const [procedures, versions] = await Promise.all([
    supabase.from("procedures").select("id, app_key, title, area, roles, review_date, archived_at").eq("service_id", serviceId),
    // Every column: the ones a SQL adds are simply missing until it is run, and nothing else stops working.
    supabase
      .from("procedure_versions")
      .select("*")
      .eq("service_id", serviceId)
      .limit(2000),
  ]);
  if (procedures.error) throw new Error(`Could not read the procedures: ${procedures.error.message}`);
  if (versions.error) throw new Error(`Could not read the versions of the procedures: ${versions.error.message}`);
  const by = new Map<string, ProcedureVersion[]>();
  for (const v of versions.data) {
    const list = by.get(v.procedure_id) ?? [];
    list.push({
      id: v.id,
      version: v.version,
      title: v.title,
      area: v.area,
      content: cleanContent(v.content),
      note: v.note,
      publishedAt: v.published_at,
      roles: v.roles ?? null,
      byName: v.by_nqsphere ? "NQSphere" : v.created_by_name,
      createdAt: v.created_at,
    });
    by.set(v.procedure_id, list);
  }
  return procedures.data.map((p) => ({
    id: p.id,
    appKey: p.app_key,
    title: p.title,
    area: p.area,
    roles: p.roles ?? [],
    reviewDate: p.review_date,
    archived: p.archived_at !== null,
    versions: by.get(p.id) ?? [],
  }));
}

export type RoleOption = { code: string; name: string };

export async function readServiceRoles(): Promise<RoleOption[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("roles").select("code, name").eq("scope", "service").order("sort_order");
  if (error) throw new Error(`Could not read the roles: ${error.message}`);
  return data;
}
