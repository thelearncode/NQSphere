import "server-only";
import { AUTH } from "@/lib/auth/codes";
import { getCurrentUser, hasAuth, type CurrentUser } from "@/lib/auth/current-user";

// Who may manage people, and which ones (docs/base-usuarios-autorizaciones.md):
//   - platform: Irene (PLATFORM.USERS.MANAGE), every person of every service. Roles and exceptions need
//     PLATFORM.AUTHORIZATIONS.MANAGE.
//   - team: a person of a service with MASTER_DATA.THE_TEAM.MANAGE, only the people of their own service, only team
//     roles (lib/people/types.ts), and never exceptions or the packages of the roles.
// The database checks the same with RLS; this is the first check, and the one that guards the admin client (Supabase
// service key) used to send invitations and to block a login.

export type PeopleScope = "platform" | "team";
export type PeopleManager = { me: CurrentUser; scope: PeopleScope; serviceId: string | null };

/** May the person logged in manage people? And with which scope. Platform wins if they had both. */
export async function peopleManager(): Promise<PeopleManager | null> {
  const me = await getCurrentUser();
  if (!me) return null;
  if (hasAuth(me, AUTH.PLATFORM_USERS_MANAGE)) return { me, scope: "platform", serviceId: null };
  if (me.service && hasAuth(me, AUTH.MASTER_DATA_THE_TEAM_MANAGE)) {
    return { me, scope: "team", serviceId: me.service.id };
  }
  return null;
}

/** May they change roles? Platform: PLATFORM.AUTHORIZATIONS.MANAGE. Team: THE_TEAM.MANAGE (team roles only). */
export async function rolesManager(): Promise<PeopleManager | null> {
  const me = await getCurrentUser();
  if (!me) return null;
  if (hasAuth(me, AUTH.PLATFORM_AUTHORIZATIONS_MANAGE)) return { me, scope: "platform", serviceId: null };
  if (me.service && hasAuth(me, AUTH.MASTER_DATA_THE_TEAM_MANAGE)) {
    return { me, scope: "team", serviceId: me.service.id };
  }
  return null;
}

/** May this manager touch a person of this service? (null service = a person of the platform). */
export function reaches(manager: PeopleManager, personServiceId: string | null): boolean {
  return manager.scope === "platform" || (personServiceId !== null && personServiceId === manager.serviceId);
}
