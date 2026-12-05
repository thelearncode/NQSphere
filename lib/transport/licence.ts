import "server-only";
import { timeZoneOf, type CurrentUser } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import { readDocumentsOf, readExceptions, readTypes } from "@/lib/documents/read";
import { isAskedOf, isRequiredOf, standingOf } from "@/lib/documents/types";
import { createClient } from "@/lib/supabase/server";

// The driver licence line at the top of Transport (docs/base-transport.md, point 3; Irene, 05/12/2026). The licence is
// a document of Documents, "Required" for educators; whoever has no car gets "Don't ask her" (option B, "en
// principio"). Transport only READS it: the warnings and the check are Documents'.
//   - Shown to herself, her coordinators and the Service Admin (who can read her documents). Not to who only works with
//     her (assistant, relief): they don't see her documents.
//   - If she has a vehicle but the licence is on "Don't ask her": orange "Not asked of her", only for her coordinators
//     and the Service Admin, never in To do (Irene, 05/12/2026: "sí, pon el aviso naranja").

/** The document of the service that is the driver licence: found by its name ("Driver licence", "Driver's license"). */
const LICENCE_NAME = /driv(er|ing)['’]?s?\s+licen[cs]e/i;

export type LicenceLine = {
  state: "valid" | "soon" | "expired" | "missing" | "waiting" | "sent_back" | "not_asked";
  expiresOn: string | null;
  name: string;
  /** Where to see or upload it. */
  href: string;
};

export async function licenceLine(
  personId: string,
  me: CurrentUser,
  opts: { canEdit: boolean; hasVehicles: boolean },
): Promise<LicenceLine | null> {
  if (!opts.canEdit || !me.service) return null;
  const types = await readTypes(me.service.id);
  const type = types.find((t) => LICENCE_NAME.test(t.name));
  if (!type) return null;
  const supabase = await createClient();
  const [roles, docs, exceptions] = await Promise.all([
    supabase.from("user_roles").select("role_code").eq("user_id", personId),
    readDocumentsOf([personId]),
    readExceptions([personId]),
  ]);
  const roleCodes = (roles.data ?? []).map((r) => r.role_code as string);
  const exception = exceptions.find((e) => e.typeId === type.id);
  const own = personId === me.id;
  const href = own ? "/master-data/my-documents" : `/master-data/the-team/${personId}`;
  if (!isAskedOf(type, roleCodes, exception?.kind)) {
    return exception?.kind === "skip" && opts.hasVehicles && !own
      ? { state: "not_asked", expiresOn: null, name: type.name, href }
      : null;
  }
  const today = formatDate(new Date(), "yyyy-mm-dd", timeZoneOf(me));
  const standing = standingOf(
    docs.filter((d) => d.typeId === type.id),
    today,
  );
  const required = isRequiredOf(type, roleCodes, exception);
  const state: LicenceLine["state"] = standing.sentBack
    ? "sent_back"
    : standing.state === "missing" && standing.waiting
      ? "waiting"
      : standing.state;
  if (state === "missing" && !required) return null;
  return { state, expiresOn: standing.current?.expiresOn ?? null, name: type.name, href };
}
