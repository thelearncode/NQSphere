import "server-only";
import { AUTH } from "@/lib/auth/codes";
import type { TodoProvider } from "@/lib/todo/provider";
import { NOT_IN_TEAM_ROLES } from "@/lib/people/types";

const DAY = 24 * 60 * 60 * 1000;
/** After how many days an invitation that is not accepted shows in To do (orange), and becomes red. */
const SHOW_AFTER_DAYS = 7;
const RED_AFTER_DAYS = 30;

type Row = {
  id: string;
  full_name: string;
  invited_at: string;
  services: { name: string } | null;
  user_roles: { role_code: string }[];
};

/**
 * People invited more than 7 days ago who have not opened the link. The button opens their file, where "Resend
 * invitation" is; resending starts the 7 days again (app_users.invited_at). RLS decides whom each one sees: the
 * platform everybody, a service its own people.
 */
function invitationsTodo(options: {
  key: string;
  entryKey: string;
  basePath: string;
  needs?: TodoProvider["needs"];
  withService: boolean;
  /** Only people of the team: a parent invited from Parents is not a team invitation (docs/base-ninos-padres.md). */
  teamOnly?: boolean;
}): TodoProvider {
  return {
    key: options.key,
    entryKey: options.entryKey,
    needs: options.needs,
    async load({ supabase }) {
      const now = Date.now();
      const { data, error } = await supabase
        .from("app_users")
        .select("id, full_name, invited_at, services(name), user_roles(role_code)")
        .eq("status", "invited")
        .lt("invited_at", new Date(now - SHOW_AFTER_DAYS * DAY).toISOString())
        .order("invited_at");
      if (error) throw new Error(error.message);

      return ((data ?? []) as unknown as Row[])
        .filter((p) => !options.teamOnly || !p.user_roles.length || p.user_roles.some((r) => !NOT_IN_TEAM_ROLES.includes(r.role_code)))
        .map((p) => {
        const days = Math.floor((now - new Date(p.invited_at).getTime()) / DAY);
        return {
          id: `${options.key}:${p.id}`,
          urgency: days >= RED_AFTER_DAYS ? "red" : "orange",
          title: "Invitation not accepted",
          detail: [p.full_name, options.withService ? p.services?.name : null, `invited ${days} days ago`]
            .filter(Boolean)
            .join(" · "),
          action: "Open",
          href: `${options.basePath}/${p.id}`,
          due: p.invited_at.slice(0, 10),
        };
      });
    },
  };
}

/** Platform -> Users (Irene): every service. */
export const platformInvitationsTodo = invitationsTodo({
  key: "invitations",
  entryKey: "users",
  basePath: "/platform/users",
  withService: true,
});

/** Master Data -> The Team: the people of the service, only for who can manage the team. */
export const teamInvitationsTodo = invitationsTodo({
  key: "team-invitations",
  entryKey: "the-team",
  basePath: "/master-data/the-team",
  needs: AUTH.MASTER_DATA_THE_TEAM_MANAGE,
  withService: false,
  teamOnly: true,
});

type PendingRow = { id: string; full_name: string; services: { name: string } | null; user_roles: { role_code: string }[] };

/**
 * "N people not invited yet" (Irene, 19/12/2026: "es algo que tenemos que tener"): people added, with nothing sent yet,
 * so that nobody stays forgotten after adding or importing a team. One row, orange, that opens the list already filtered
 * by Status = Not invited (the list of people is called "people"; its Status filter shows "Not invited"). It shows from
 * the first one: Irene wants to see it while she tests with everything.
 */
function notInvitedTodo(options: {
  key: string;
  entryKey: string;
  page: string;
  needs?: TodoProvider["needs"];
  teamOnly?: boolean;
  /** Platform: only the people of the platform and the admins of the services; the team of a service is its admin's to invite. */
  adminsOnly?: boolean;
}): TodoProvider {
  return {
    key: options.key,
    entryKey: options.entryKey,
    needs: options.needs,
    async load({ supabase }) {
      const { data, error } = await supabase
        .from("app_users")
        .select("id, full_name, services(name), user_roles(role_code)")
        .eq("status", "not_invited")
        .order("full_name");
      if (error) throw new Error(error.message);
      const people = ((data ?? []) as unknown as PendingRow[])
        .filter((p) => !options.teamOnly || !p.user_roles.length || p.user_roles.some((r) => !NOT_IN_TEAM_ROLES.includes(r.role_code)))
        .filter((p) => !options.adminsOnly || !p.services || p.user_roles.some((r) => r.role_code === "SERVICE_ADMIN"));
      if (people.length === 0) return [];
      const names = people.slice(0, 3).map((p) => p.full_name);
      return [
        {
          id: `${options.key}:all`,
          urgency: "orange",
          title: people.length === 1 ? "1 person not invited yet" : `${people.length} people not invited yet`,
          detail: names.join(", ") + (people.length > 3 ? "…" : ""),
          action: "Open",
          href: `${options.page}?people.f.status=Not%20invited`,
          count: people.length,
        },
      ];
    },
  };
}

/** Platform -> Users (Irene): the people of the platform and the admins of the services not invited yet. */
export const platformNotInvitedTodo = notInvitedTodo({
  key: "not-invited",
  entryKey: "users",
  page: "/platform/users",
  adminsOnly: true,
});

/** Master Data -> The Team: the people of the service not invited yet, only for who can manage the team. */
export const teamNotInvitedTodo = notInvitedTodo({
  key: "team-not-invited",
  entryKey: "the-team",
  page: "/master-data/the-team",
  needs: AUTH.MASTER_DATA_THE_TEAM_MANAGE,
  teamOnly: true,
});
