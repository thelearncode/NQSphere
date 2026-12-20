// Two modes for a person who is both Coordinator and Service Admin (Irene, 20/12/2026: "una coordinadora puede ser a la
// vez el service admin, pero no quiero que tenga dos usuarios"; docs/base-usuarios-autorizaciones.md, mockup
// docs/mockups/nqsphere-modes.html). One login, two roles; the person works in ONE of them at a time and the menu, the
// pages and To do follow that role. Plain module: the server and the browser both read it.

/** The roles that become a mode. Only a person who has BOTH sees the switch; with one role nothing changes. */
export const MODE_ROLES = ["COORDINATOR", "SERVICE_ADMIN"] as const;
export type ModeRole = (typeof MODE_ROLES)[number];

/** The mode a person starts in when they have not chosen yet: their daily work, not the administration. */
export const DEFAULT_MODE: ModeRole = "COORDINATOR";

/** The cookie with the mode the person chose (it is only a preference: the server checks they have the role). */
export const MODE_COOKIE = "nq_mode";
/** Lives a few seconds: tells the page that the app changed the mode by itself (a link from the other mode). */
export const MODE_NOTE_COOKIE = "nq_mode_note";

/** The short name in the switch and in the tag next to the photo. */
export const MODE_LABEL: Record<ModeRole, string> = { COORDINATOR: "Coordinator", SERVICE_ADMIN: "Admin" };
/** The name of the role, for the subtitle of Home. */
export const MODE_ROLE_NAME: Record<ModeRole, string> = { COORDINATOR: "Coordinator", SERVICE_ADMIN: "Service Admin" };

export const isModeRole = (value: unknown): value is ModeRole =>
  typeof value === "string" && (MODE_ROLES as readonly string[]).includes(value);

export const otherMode = (mode: ModeRole): ModeRole => (mode === "COORDINATOR" ? "SERVICE_ADMIN" : "COORDINATOR");

/** The address that changes the mode (app/mode/route.ts) and then goes to `next`. */
export function modeHref(to: ModeRole, next = "/", jump = false): string {
  return `/mode?to=${to}&next=${encodeURIComponent(next)}${jump ? "&jump=1" : ""}`;
}
