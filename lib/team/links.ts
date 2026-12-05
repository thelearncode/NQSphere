import "server-only";
import { createClient } from "@/lib/supabase/server";
import { ROLE_OF_KIND, UUID, type LinkKind, type PersonOption, type TeamAccess, type TeamLink } from "@/lib/team/types";

// Who works with whom in a service (table team_links; Irene, 04/12/2026, docs/base-the-team.md, "Relaciones y
// visibilidad"). One row = one person with one educator:
//   - coordinator: an educator can have several, and any of them approves her things and edits her records. A
//     coordinator also coordinates assistants (Irene, 05/12/2026): then educator_id is the assistant.
//   - assistant: works at the home of the educator. Many to many.
//   - relief: covers the educator ("es como una sustituta"). From a date, until a date or with no end.
// Only a coordinator link opens the records of an educator (public.can_see_team_member, public.can_edit_team_member:
// herself, her coordinators, who manages the team; SERVICE.ALL_DATA sees them). Her assistants and reliefs see nothing
// of hers (Irene, 05/12/2026); works_with (any link) is kept for what they will see: her parents and children. Only who manages the
// team (MASTER_DATA.THE_TEAM.MANAGE) sets them (lib/team/actions.ts).

type Row = {
  id: string;
  kind: LinkKind;
  member_id: string;
  educator_id: string;
  starts_on: string | null;
  ends_on: string | null;
  member: { full_name: string } | null;
  educator: { full_name: string } | null;
};

const COLUMNS =
  "id, kind, member_id, educator_id, starts_on, ends_on, member:app_users!team_links_member_id_fkey(full_name), educator:app_users!team_links_educator_id_fkey(full_name)";

const toLink = (r: Row): TeamLink => ({
  id: r.id,
  kind: r.kind,
  memberId: r.member_id,
  memberName: r.member?.full_name ?? "Unknown",
  educatorId: r.educator_id,
  educatorName: r.educator?.full_name ?? "Unknown",
  startsOn: r.starts_on,
  endsOn: r.ends_on,
});

/** The links of a person, both ways: who works with her (she is the educator) and with whom she works. */
export async function linksOf(personId: string): Promise<{ withHer: TeamLink[]; sheWorksWith: TeamLink[] }> {
  if (!UUID.test(personId)) return { withHer: [], sheWorksWith: [] };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("team_links")
    .select(COLUMNS)
    .or(`educator_id.eq.${personId},member_id.eq.${personId}`);
  if (error) throw new Error(`Could not read who works with whom: ${error.message}`);
  const links = (data as unknown as Row[]).map(toLink);
  return {
    withHer: links.filter((l) => l.educatorId === personId).sort((a, b) => a.memberName.localeCompare(b.memberName)),
    sheWorksWith: links
      .filter((l) => l.memberId === personId)
      .sort((a, b) => a.educatorName.localeCompare(b.educatorName)),
  };
}

/** What the person logged in may do with the records of another person of the team: the database decides. */
export async function teamAccess(personId: string): Promise<TeamAccess> {
  if (!UUID.test(personId)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("team_record_access", { p_person: personId });
  if (error) throw new Error(`Could not check the access: ${error.message}`);
  return data === "edit" || data === "view" ? data : null;
}

/**
 * Of these people, the relief educators: "Relief educator (no home of their own)" ticked in their professional details
 * (Irene, 04/12/2026: "relief no es más que una educadora sin casa"; 06/12/2026: only they are offered as relief).
 * Read with the session: who manages the team reads every profile.
 */
export async function reliefIdsOf(ids: string[]): Promise<Set<string>> {
  if (ids.length === 0) return new Set();
  const supabase = await createClient();
  const { data, error } = await supabase.from("team_profiles").select("user_id, answers").in("user_id", ids);
  if (error) throw new Error(`Could not read the professional details: ${error.message}`);
  return new Set(
    data
      .filter((p) => (p.answers as Record<string, unknown> | null)?.relief_only === "yes")
      .map((p) => p.user_id as string),
  );
}

/**
 * The people of the service (not archived) who can be on each side of a link: the educators, and for each kind who can
 * work with them (coordinators, assistants, relief educators). Read with the session: RLS gives the service.
 */
export async function peopleForLinks(
  serviceId: string,
): Promise<{ educators: PersonOption[] } & Record<LinkKind, PersonOption[]>> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("app_users")
    .select("id, full_name, user_roles(role_code)")
    .eq("service_id", serviceId)
    .neq("status", "archived")
    .order("full_name");
  if (error) throw new Error(`Could not read the team: ${error.message}`);
  const people = (data as unknown as { id: string; full_name: string; user_roles: { role_code: string }[] }[]).map(
    (p) => ({ option: { value: p.id, label: p.full_name }, roles: p.user_roles.map((r) => r.role_code) }),
  );
  const withRole = (role: string) => people.filter((p) => p.roles.includes(role)).map((p) => p.option);
  const educators = withRole("EDUCATOR");
  const relief = await reliefIdsOf(educators.map((e) => e.value));
  return {
    educators,
    coordinator: withRole(ROLE_OF_KIND.coordinator),
    assistant: withRole(ROLE_OF_KIND.assistant),
    relief: educators.filter((e) => relief.has(e.value)),
  };
}
