import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { AuthCode } from "@/lib/auth/codes";
import { isDateFormat, type DateFormat } from "@/lib/date-format";
import type { UserStatus } from "@/lib/people/types";
import { MODE_COOKIE, MODE_ROLES, DEFAULT_MODE, isModeRole, modeHref, otherMode, type ModeRole } from "@/lib/auth/modes";

/** The time zone of people without a service (the master admin) and of services without one. */
export const DEFAULT_TIME_ZONE = "Australia/Perth";

export type CurrentUser = {
  id: string;
  email: string | null;
  /** The row of app_users; null when the login exists but the person is not set up in the app yet. */
  profile: {
    fullName: string;
    status: UserStatus;
    /** How they want to see dates (My profile). */
    dateFormat: DateFormat;
  } | null;
  /** Their service; null for people of the platform (the master admin) and for people not set up. */
  service: { id: string; name: string; timeZone: string } | null;
  /** Names of their roles, in the order of the roles table. */
  roles: string[];
  /** The codes of their roles (SERVICE_ADMIN, COORDINATOR…): for who is of which level, not for what they may do. In a mode, without the role of the other mode. */
  roleCodes: string[];
  /** The codes the person has today (roles + granted - revoked, only contracted modules): public.my_authorizations(). In a mode, without the codes only the other mode role gives. */
  authorizations: ReadonlySet<string>;
  /** Only for a person who is both Coordinator and Service Admin: the mode they work in and the other one (lib/auth/modes.ts). */
  modes: { active: ModeRole; other: ModeRole } | null;
};

type ProfileRow = {
  full_name: string;
  date_format: string;
  status: UserStatus;
  services: { id: string; name: string; time_zone: string } | null;
};
type RoleRow = { role_code: string; roles: { name: string; sort_order: number } | null };

/** What is read once per request, whatever the mode: the mode only decides which part of it counts. */
type Base = Omit<CurrentUser, "authorizations" | "roleCodes" | "modes"> & {
  allRoleCodes: string[];
  allAuthorizations: ReadonlySet<string>;
  /** The codes each mode role gives; only for a person who has both roles. */
  packages: Record<ModeRole, ReadonlySet<string>> | null;
};

// The person who is logged in, read once per request (React cache): every page and component of the request shares it.
// null = no session. Everything goes through RLS: a person only reads their own row, roles and service.
const readBase = cache(async (): Promise<Base | null> => {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const claims = claimsData?.claims;
  if (!claims?.sub) return null;

  const [profileResult, rolesResult, authResult] = await Promise.all([
    supabase
      .from("app_users")
      .select("full_name, status, date_format, services(id, name, time_zone)")
      .eq("id", claims.sub)
      .maybeSingle(),
    supabase.from("user_roles").select("role_code, roles(name, sort_order)").eq("user_id", claims.sub),
    supabase.rpc("my_authorizations"),
  ]);
  if (profileResult.error) throw new Error(`Could not read the user: ${profileResult.error.message}`);
  if (rolesResult.error) throw new Error(`Could not read the roles: ${rolesResult.error.message}`);
  if (authResult.error) throw new Error(`Could not read the authorizations: ${authResult.error.message}`);

  const row = profileResult.data as ProfileRow | null;
  const roleRows = (rolesResult.data ?? []) as unknown as RoleRow[];
  const roles = roleRows
    .map((r) => r.roles)
    .filter((r): r is { name: string; sort_order: number } => r !== null)
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((r) => r.name);
  const allRoleCodes = roleRows.map((r) => r.role_code);
  const codes = Array.isArray(authResult.data) ? authResult.data.filter((c): c is string => typeof c === "string") : [];

  // Both mode roles: read what each one gives (the catalogue of roles is readable by anybody with a session). If it
  // cannot be read the person keeps the merged menu of before, and the error is logged.
  let packages: Base["packages"] = null;
  if (MODE_ROLES.every((m) => allRoleCodes.includes(m))) {
    const pack = await supabase.from("role_authorizations").select("role_code, authorization_code").in("role_code", [...MODE_ROLES]);
    if (pack.error) {
      console.error("Could not read the codes of the modes:", pack.error.message);
    } else {
      const sets: Record<ModeRole, Set<string>> = { COORDINATOR: new Set(), SERVICE_ADMIN: new Set() };
      for (const p of pack.data ?? []) if (isModeRole(p.role_code)) sets[p.role_code].add(p.authorization_code as string);
      packages = sets;
    }
  }

  return {
    id: claims.sub,
    email: typeof claims.email === "string" ? claims.email : null,
    profile: row
      ? {
          fullName: row.full_name,
          status: row.status,
          dateFormat: isDateFormat(row.date_format) ? row.date_format : "dd/mm/yyyy",
        }
      : null,
    service: row?.services
      ? { id: row.services.id, name: row.services.name, timeZone: row.services.time_zone }
      : null,
    roles,
    allRoleCodes,
    allAuthorizations: new Set(codes),
    packages,
  };
});

/**
 * The person as they are in one mode: the codes of the OTHER mode role (the ones the active role does not also give) are
 * left out, and so is that role in `roleCodes`. A person without both roles has no modes: everything they have.
 * The database (RLS) still uses all their roles: the mode is how the app shows and checks things, not a second login.
 */
function inMode(base: Base, mode: ModeRole | null): CurrentUser {
  const { allRoleCodes, allAuthorizations, packages, ...person } = base;
  if (!packages || !mode) return { ...person, roleCodes: allRoleCodes, authorizations: allAuthorizations, modes: null };
  const other = otherMode(mode);
  const left = new Set([...packages[other]].filter((c) => !packages[mode].has(c)));
  return {
    ...person,
    roleCodes: allRoleCodes.filter((c) => c !== other),
    authorizations: new Set([...allAuthorizations].filter((c) => !left.has(c))),
    modes: { active: mode, other },
  };
}

/** The mode in the cookie, or the default one. Only called for a person who has both roles. */
async function chosenMode(): Promise<ModeRole> {
  const value = (await cookies()).get(MODE_COOKIE)?.value;
  return isModeRole(value) ? value : DEFAULT_MODE;
}

/** The person who is logged in, in the mode they chose (the cookie). */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const base = await readBase();
  if (!base) return null;
  return inMode(base, base.packages ? await chosenMode() : null);
});

/** The same person in a given mode (for the numbers of the other mode); itself if they have no modes. */
export const getUserInMode = cache(async (mode: ModeRole): Promise<CurrentUser | null> => {
  const base = await readBase();
  return base ? inMode(base, mode) : null;
});

export function hasAuth(user: CurrentUser | null, code: AuthCode): boolean {
  return Boolean(user?.authorizations.has(code));
}

/**
 * For the top of a protected page: the person must be logged in and have the code. Without session: to the login.
 * Without the code: "not found" (the page does not say it exists). Hiding the menu entry is not enough: this is the check.
 */
export async function requireAuth(code: AuthCode): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login");
  if (!hasAuth(user, code)) {
    // A page of the OTHER mode (a link from an email, a bookmark): the app changes the mode, opens the page and says so.
    // x-nq-path is the address of the request, put there by the proxy (lib/supabase/proxy.ts); without it, "not found".
    if (user.modes) {
      const other = await getUserInMode(user.modes.other);
      const path = (await headers()).get("x-nq-path");
      if (other && hasAuth(other, code) && path?.startsWith("/") && !path.startsWith("//")) {
        redirect(modeHref(user.modes.other, path, true));
      }
    }
    notFound();
  }
  return user;
}

/** The time zone the person sees dates in: their service's, or Perth for the platform. */
export const timeZoneOf = (user: CurrentUser | null) => user?.service?.timeZone ?? DEFAULT_TIME_ZONE;

/** Initials for the avatar: "Sarah Jones" -> "SJ". */
export function initialsOf(name: string | null | undefined): string {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}
