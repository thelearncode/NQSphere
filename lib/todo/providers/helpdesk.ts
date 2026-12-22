import "server-only";
import type { TodoProvider } from "@/lib/todo/provider";
import type { TodoItem } from "@/lib/todo/types";
import { isOpen, type HdAccess, type HdPriority, type HdStatus } from "@/lib/helpdesk/types";

// To do of the Helpdesk (docs/base-helpdesk.md, point 13), calculated from what the person sees (public.helpdesk_list):
//   - Who asked: each ticket waiting for her answer ("Waiting for your answer"), and each resolved one asking "Did this
//     solve it?". Orange.
//   - Who handles tickets: one row, "N tickets nobody has taken" (what reaches her and nobody has taken). Red if one is
//     High or Critical, or has waited more than 2 working days; orange otherwise.

type Row = {
  ticket_id: string;
  code: string;
  subject: string;
  status: HdStatus;
  priority: HdPriority;
  assigned_to: string | null;
  created_at: string;
  access: HdAccess;
  to_handle: boolean;
};

/** Working days (Monday to Friday) between a day and today, both YYYY-MM-DD. */
function workingDaysBetween(from: string, to: string): number {
  let n = 0;
  const d = new Date(`${from}T12:00:00Z`);
  const end = new Date(`${to}T12:00:00Z`);
  while (d < end) {
    d.setUTCDate(d.getUTCDate() + 1);
    const day = d.getUTCDay();
    if (day !== 0 && day !== 6) n++;
  }
  return n;
}

export const helpdeskTodo: TodoProvider = {
  key: "helpdesk",
  entryKey: "helpdesk",
  // Her tickets have their own tab in Follow-up (Irene, 21/12/2026), not rows of the To do.
  forPerson: { how: "private" },
  async load({ supabase, today, timeZone }) {
    const { data, error } = await supabase.rpc("helpdesk_list");
    // Before the SQL of Helpdesk is run there is nothing to do yet (not an error to show on Home).
    if (error && ["PGRST202", "42883"].includes(error.code ?? "")) return [];
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as Row[];
    const items: TodoItem[] = [];

    for (const r of rows) {
      if (r.access !== "requester") continue;
      if (r.status === "waiting") {
        items.push({
          id: `helpdesk:waiting:${r.ticket_id}`,
          urgency: "orange",
          title: `Waiting for your answer: ${r.subject}`,
          detail: r.code,
          action: "Answer",
          href: `/helpdesk/${r.code}`,
        });
      } else if (r.status === "resolved") {
        items.push({
          id: `helpdesk:solved:${r.ticket_id}`,
          urgency: "orange",
          title: `Did this solve it? ${r.subject}`,
          detail: `${r.code} · resolved`,
          action: "Answer",
          href: `/helpdesk/${r.code}`,
        });
      }
    }

    const nobody = rows.filter((r) => r.to_handle && !r.assigned_to && isOpen(r.status));
    if (nobody.length) {
      const dayOf = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone }).format(new Date(iso));
      const red = nobody.some(
        (r) => r.priority === "high" || r.priority === "critical" || workingDaysBetween(dayOf(r.created_at), today) > 2,
      );
      items.push({
        id: "helpdesk:nobody",
        urgency: red ? "red" : "orange",
        title: nobody.length === 1 ? `1 ticket nobody has taken: ${nobody[0].subject}` : `${nobody.length} tickets nobody has taken`,
        detail: nobody.length === 1 ? nobody[0].code : "Helpdesk",
        action: "Open",
        href: nobody.length === 1 ? (nobody[0].access === "support" ? `/helpdesk/${nobody[0].ticket_id}` : `/helpdesk/${nobody[0].code}`) : "/helpdesk?view=handle",
        count: nobody.length,
      });
    }
    return items;
  },
};
