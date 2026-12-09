import "server-only";
import { readGuides } from "@/lib/procedures/guides";
import { readProcedures, standing, type Procedure } from "@/lib/procedures/read";
import { changesOf, countChanges, type Changes, type Guide } from "@/lib/procedures/types";

// The procedures of a service, one line each, whether the app wrote them or the service did. The ones of the app are
// there from the start, before the database has a row for them (a row appears the first time one is touched).

export type ProcedureItem = {
  /** What goes in the address: the key of the guide, or the id of one the service wrote. */
  ref: string;
  id: string | null;
  appKey: string | null;
  title: string;
  area: string;
  roles: string[];
  guide: Guide | null;
  row: Procedure | null;
  published: ReturnType<typeof standing>["published"];
  draft: ReturnType<typeof standing>["draft"];
  history: ReturnType<typeof standing>["history"];
  /** What the app would now write differently from what is published; null when nothing waits. */
  changes: Changes | null;
};

function item(guide: Guide | null, row: Procedure | null): ProcedureItem {
  const { published, draft, history } = standing(row);
  const changes = guide && published ? changesOf(published.content, guide) : null;
  return {
    ref: guide?.key ?? row!.id,
    id: row?.id ?? null,
    appKey: guide?.key ?? null,
    // The ones of the app take their name from the code: the service changes the steps, not the name.
    title: guide?.title ?? published?.title ?? row!.title,
    area: guide?.area ?? published?.area ?? row!.area,
    roles: row?.roles ?? guide!.roles,
    guide,
    row,
    published,
    draft,
    history,
    changes: changes && countChanges(changes) ? changes : null,
  };
}

/**
 * Who manages gets every one. Who only reads gets what the database let them read: the published ones with one of
 * their roles.
 */
export async function readOverview(serviceId: string, manages: boolean): Promise<ProcedureItem[]> {
  const [guides, rows] = await Promise.all([readGuides(serviceId), readProcedures(serviceId)]);
  const byKey = new Map(rows.filter((r) => r.appKey).map((r) => [r.appKey!, r]));
  const app = guides.map((g) => item(g, byKey.get(g.key) ?? null));
  const own = rows.filter((r) => !r.appKey).map((r) => item(null, r));
  const all = [...app, ...own.sort((a, b) => a.title.localeCompare(b.title))];
  return manages ? all : all.filter((p) => p.published && !p.row?.archived);
}
