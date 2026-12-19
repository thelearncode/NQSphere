import type { CurrentUser } from "@/lib/auth/current-user";

// Who is above whom in a service's team (Irene, 19/12/2026: "una coordinadora puede tener acceso a todo el sistema,
// siempre que esté por debajo de ella, o sea educadoras, asistentes…"). A person sees the data of people of a LOWER
// level than her own, and never her own level or above, whatever authorizations she has (SERVICE.ALL_DATA widens
// whom she sees among the lower ones, it does not lift the levels). Only the Service Admin sees everybody.
const LEVEL: Record<string, number> = { SERVICE_ADMIN: 3, COORDINATOR: 2, EDUCATOR: 1, ASSISTANT: 0 };

/** The level of somebody with these role codes: the highest of them (a coordinator who is also an educator is a coordinator). */
export const levelOf = (roleCodes: string[]) => Math.max(0, ...roleCodes.map((c) => LEVEL[c] ?? 0));

/** May this person look at the data of somebody with these roles (herself apart): the Service Admin all, the rest only lower levels. */
export function seesLevelOf(me: Pick<CurrentUser, "roleCodes">, personRoleCodes: string[]): boolean {
  if (me.roleCodes.includes("SERVICE_ADMIN")) return true;
  return levelOf(personRoleCodes) < levelOf(me.roleCodes);
}
