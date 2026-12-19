// The people of the app (app_users): shared by Platform -> Users (Irene, every service) and Master Data -> The Team
// (a service, its own team). Shared by the pages (server), the screens (client) and the actions (lib/people/actions.ts).

// "not_invited": the person is added (roles, links, file) but nothing has been sent yet; the invitation goes later from
// the file or the list (Irene, 18/12/2026, docs/base-the-team.md). Like "invited", it has no codes.
export type UserStatus = "not_invited" | "invited" | "active" | "archived";

/** How each status is shown (a Pill). */
export const STATUS: Record<UserStatus, { label: string; tone: "ok" | "warn" | "neutral" }> = {
  active: { label: "Active", tone: "ok" },
  not_invited: { label: "Not invited", tone: "neutral" },
  invited: { label: "Invited", tone: "warn" },
  archived: { label: "Archived", tone: "neutral" },
};

export type UserRow = {
  id: string;
  initials: string;
  fullName: string;
  email: string;
  status: UserStatus;
  /** null = a person of the platform (no service). */
  serviceId: string | null;
  serviceName: string | null;
  roles: string[];
  /**
   * The Team: who coordinates this person, for an educator or an assistant (undefined for the rest). Its own column, not
   * the Status (Irene, 19/12/2026: "el status es otra cosa"; before, 05/12/2026, it was a mark in Status).
   */
  coordinators?: string[];
};

export type Option = { value: string; label: string };

/**
 * Roles that are not part of The Team: parents are added from Parents, with their children (Irene and Claude,
 * 04/12/2026, docs/base-usuarios-autorizaciones.md). Every other role of a service is a team role, also new ones.
 */
export const NOT_IN_TEAM_ROLES: readonly string[] = ["PARENT"];

export const isTeamRole = (role: { code: string; scope: string }) =>
  role.scope === "service" && !NOT_IN_TEAM_ROLES.includes(role.code);
