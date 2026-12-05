import { AUTH } from "@/lib/auth/codes";

/**
 * Codes a role can never lose. The master admin can't take away from their own role the code to manage roles:
 * nobody could give it back from the app.
 */
const LOCKED: Record<string, string[]> = { MASTER_ADMIN: [AUTH.PLATFORM_AUTHORIZATIONS_MANAGE] };

export function lockedCodes(roleCode: string): string[] {
  return LOCKED[roleCode] ?? [];
}
