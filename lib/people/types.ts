// The people of the app (app_users): shared by Platform -> Users (Irene, every service) and Master Data -> The Team
// (a service, its own team). Shared by the pages (server), the screens (client) and the actions (lib/people/actions.ts).

export type UserStatus = "invited" | "active" | "archived";

/** How each status is shown (a Pill). */
export const STATUS: Record<UserStatus, { label: string; tone: "ok" | "warn" | "neutral" }> = {
  active: { label: "Active", tone: "ok" },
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
  /** Orange marks next to the status: something missing (The Team: "No coordinator"). Irene, 05/12/2026: in Status, not in Roles. */
  warnings?: string[];
};

export type Option = { value: string; label: string };

/**
 * Roles that are not part of The Team: parents are added from Parents, with their children (Irene and Claude,
 * 04/12/2026, docs/base-usuarios-autorizaciones.md). Every other role of a service is a team role, also new ones.
 */
export const NOT_IN_TEAM_ROLES: readonly string[] = ["PARENT"];

export const isTeamRole = (role: { code: string; scope: string }) =>
  role.scope === "service" && !NOT_IN_TEAM_ROLES.includes(role.code);
