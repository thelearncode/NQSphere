import "server-only";
import { readGuides } from "@/lib/procedures/guides";
import { readProcedures, standing, type Procedure } from "@/lib/procedures/read";
import { changesOf, countChanges, type Changes, type Guide } from "@/lib/procedures/types";

// The procedures of a service, one line each, whether the app wrote them or the service did. The ones of the app are
// published first by NQSphere, service by service (Irene, 13/12/2026: "la creación automática no puede dejarse al
// usuario... cada uno tiene su procedimiento, se tiene que personalizar"): until then the service does not see them, and
// what the app changes afterwards waits for NQSphere, not for the service.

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

function item(guide: Guide | null, row: Procedure | null, platform: boolean): ProcedureItem {
  const { published, draft, history } = standing(row);
  const changes = platform && guide && published ? changesOf(published.content, guide) : null;
  return {
    ref: guide?.key ?? row!.id,
    id: row?.id ?? null,
    appKey: guide?.key ?? null,
    // The ones of the app take their name from the code: the service changes the steps, not the name.
    title: guide?.title ?? published?.title ?? row!.title,
    area: guide?.area ?? published?.area ?? row!.area,
    // A row of the app has no roles until NQSphere publishes it: the usual ones until then.
    roles: row && (published || !guide || row.roles.length) ? row.roles : guide!.roles,
    guide,
    row,
    published,
    draft,
    history,
    changes: changes && countChanges(changes) ? changes : null,
  };
}

/**
 * `platform` (NQSphere): every one, the ones of the app included before their first version. In the service: who manages
 * gets its own and the published ones of the app; who only reads gets what the database let them read, the published
 * ones with one of their roles.
 */
export async function readOverview(serviceId: string, manages: boolean, platform = false): Promise<ProcedureItem[]> {
  const [guides, rows] = await Promise.all([readGuides(serviceId, platform), readProcedures(serviceId)]);
  const byKey = new Map(rows.filter((r) => r.appKey).map((r) => [r.appKey!, r]));
  const app = guides.map((g) => item(g, byKey.get(g.key) ?? null, platform));
  const own = rows.filter((r) => !r.appKey).map((r) => item(null, r, platform));
  const all = [...app, ...own.sort((a, b) => a.title.localeCompare(b.title))];
  // The service's own that were never published are only a draft, which NQSphere can't read: nothing to show.
  if (platform) return all.filter((p) => p.appKey || p.published);
  return all.filter((p) => (p.published ? manages || !p.row?.archived : manages && !p.appKey));
}

export type ProcedureSummary = {
  total: number;
  published: number;
  /** The ones of the app that NQSphere has not published yet for this service. */
  toPublish: number;
  /** A published one that the app would now write differently. */
  waiting: number;
  /** The day of the last version published, or null when nothing is published. */
  updatedAt: string | null;
};

/** What the card "Procedures" of Platform -> Services -> the service says at a glance (Irene, 18/12/2026). */
export async function readProcedureSummary(serviceId: string): Promise<ProcedureSummary> {
  const all = await readOverview(serviceId, true, true);
  const dates = all.map((p) => p.published?.publishedAt).filter((d): d is string => Boolean(d)).sort();
  return {
    total: all.length,
    published: all.filter((p) => p.published).length,
    toPublish: all.filter((p) => p.appKey && !p.published).length,
    waiting: all.filter((p) => p.changes).length,
    updatedAt: dates.length ? dates[dates.length - 1] : null,
  };
}
