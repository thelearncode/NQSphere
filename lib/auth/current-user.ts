import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { AuthCode } from "@/lib/auth/codes";
import { isDateFormat, type DateFormat } from "@/lib/date-format";
import type { UserStatus } from "@/lib/people/types";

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
  /** The codes of their roles (SERVICE_ADMIN, COORDINATOR…): for who is of which level, not for what they may do. */
  roleCodes: string[];
  /** The codes the person has today (roles + granted - revoked, only contracted modules): public.my_authorizations(). */
  authorizations: ReadonlySet<string>;
};

type ProfileRow = {
  full_name: string;
  date_format: string;
  status: UserStatus;
  services: { id: string; name: string; time_zone: string } | null;
};
type RoleRow = { role_code: string; roles: { name: string; sort_order: number } | null };

// The person who is logged in, read once per request (React cache): every page and component of the request shares it.
// null = no session. Everything goes through RLS: a person only reads their own row, roles and service.
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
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
  const roles = ((rolesResult.data ?? []) as unknown as RoleRow[])
    .map((r) => r.roles)
    .filter((r): r is { name: string; sort_order: number } => r !== null)
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((r) => r.name);
  const codes = Array.isArray(authResult.data) ? authResult.data.filter((c): c is string => typeof c === "string") : [];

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
    roleCodes: ((rolesResult.data ?? []) as unknown as RoleRow[]).map((r) => r.role_code),
    authorizations: new Set(codes),
  };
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
  if (!hasAuth(user, code)) notFound();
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
