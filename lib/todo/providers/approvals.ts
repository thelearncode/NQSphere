import "server-only";
import type { TodoProvider } from "@/lib/todo/provider";

const DAY = 24 * 60 * 60 * 1000;
/** A request waiting longer than this makes the row red (someone may be blocked: an outing, a new device...). */
const RED_AFTER_DAYS = 3;

/**
 * Approvals: one row that sums up what waits for the person's decision (docs/base-todo-aprobaciones.md: each request
 * is not repeated in To do; the row opens the inbox). RLS gives the requests of their service whose approval code they
 * have, plus their own; their own are left out (nobody decides their own request).
 */
export const approvalsTodo: TodoProvider = {
  key: "approvals",
  entryKey: "approvals",
  async load({ supabase, user }) {
    const { data, count, error } = await supabase
      .from("approval_requests")
      .select("requested_at", { count: "exact" })
      .eq("status", "waiting")
      .neq("requested_by", user.id)
      .order("requested_at")
      .limit(1);
    if (error) throw new Error(error.message);
    const n = count ?? 0;
    if (n === 0) return [];

    const oldest = data?.[0]?.requested_at as string | undefined;
    const days = oldest ? Math.floor((Date.now() - new Date(oldest).getTime()) / DAY) : 0;
    return [
      {
        id: "approvals:waiting",
        urgency: days >= RED_AFTER_DAYS ? "red" : "orange",
        title: n === 1 ? "1 request waiting for your approval" : `${n} requests waiting for your approval`,
        detail: days > 0 ? `The oldest, ${days} ${days === 1 ? "day" : "days"} ago` : "Sent today",
        action: "Review",
        href: "/approvals",
        due: oldest?.slice(0, 10),
        count: n,
      },
    ];
  },
};
