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
