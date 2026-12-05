// Who works with whom in a service: what the server and the screens share (lib/team/links.ts reads, lib/team/actions.ts
// changes). Irene, 04/12/2026, docs/base-the-team.md, "Relaciones y visibilidad".

export const LINK_KINDS = ["coordinator", "assistant", "relief"] as const;
export type LinkKind = (typeof LINK_KINDS)[number];

/** The role the person who works with the educator must have, for each kind (the database checks the same). */
export const ROLE_OF_KIND: Record<LinkKind, string> = {
  coordinator: "COORDINATOR",
  assistant: "ASSISTANT",
  relief: "EDUCATOR",
};

/**
 * The roles of the person covered by a link (the column educator_id). An educator always; for a coordinator, also an
 * assistant (Irene, 05/12/2026: "una coordinadora también debe tener asignados asistentes, no solo educadoras"). The
 * database checks the same (public.team_links_guard), and works_with(person, true) then says "I am her coordinator".
 */
export const coveredRoles = (kind: LinkKind): string[] =>
  kind === "coordinator" ? ["EDUCATOR", "ASSISTANT"] : ["EDUCATOR"];

export const KIND_LABEL: Record<LinkKind, { one: string; many: string }> = {
  coordinator: { one: "Coordinator", many: "Coordinators" },
  assistant: { one: "Assistant", many: "Assistants" },
  relief: { one: "Relief educator", many: "Relief educators" },
};

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type TeamLink = {
  id: string;
  kind: LinkKind;
  memberId: string;
  memberName: string;
  educatorId: string;
  educatorName: string;
  /** YYYY-MM-DD. null = since always. Only a relief has dates (Irene, 04/12/2026). */
  startsOn: string | null;
  /** YYYY-MM-DD. null = no end ("no pondría una fecha de fin cercana, y así puede verlo siempre"). */
  endsOn: string | null;
};

/** Is the link in force on this day (YYYY-MM-DD)? No start = since always; no end = for ever. */
export const isCurrent = (l: Pick<TeamLink, "startsOn" | "endsOn">, today: string) =>
  (!l.startsOn || l.startsOn <= today) && (!l.endsOn || l.endsOn >= today);

export type PersonOption = { value: string; label: string };

/** What the person logged in may do with the records of another person of the team (the database decides). */
export type TeamAccess = "edit" | "view" | null;
