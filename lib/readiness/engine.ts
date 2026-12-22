import "server-only";
import { cache } from "react";
import { AUTH } from "@/lib/auth/codes";
import { getCurrentUser } from "@/lib/auth/current-user";
import { runMenuSources } from "@/lib/menu/sources";
import { READINESS_SOURCES } from "@/lib/readiness/sources";
import { AREAS, type Check } from "@/lib/readiness/types";

export type Readiness = {
  checks: Check[];
  /** The menus that could not be read: the rest still shows. */
  failed: string[];
  /** The Service Admin sees the whole service; a coordinator only her educators. */
  whole: boolean;
};

/**
 * Readiness of the person who is logged in, calculated now and never stored (docs/base-readiness.md, as To do:
 * docs/base-todo-aprobaciones.md). Once per request. Only the sources of menus the person can open run, with her
 * session (RLS): a tile only shows if she can open its menu and the service has the module. One that fails does not hide
 * the rest.
 */
export const getReadiness = cache(async (): Promise<Readiness> => {
  const [{ parts, failed }, user] = await Promise.all([runMenuSources(READINESS_SOURCES, "Readiness"), getCurrentUser()]);
  const order = new Map(AREAS.map((a, i) => [a.key, i]));
  const checks = parts
    .flatMap((p) => p.items)
    // The areas in their order; inside one, the order the sources gave (the service's own order of documents and training).
    .map((c, i) => ({ c, i }))
    .sort((a, b) => (order.get(a.c.area) ?? 0) - (order.get(b.c.area) ?? 0) || a.i - b.i)
    .map((x) => x.c);
  return { checks, failed, whole: Boolean(user?.authorizations.has(AUTH.SERVICE_ALL_DATA)) };
});
