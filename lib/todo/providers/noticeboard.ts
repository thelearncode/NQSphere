import "server-only";
import { formatDate } from "@/lib/date-format";
import { canWrite } from "@/lib/noticeboard/read";
import { CONFIRM_TEXT, type Confirm } from "@/lib/noticeboard/types";
import type { TodoProvider } from "@/lib/todo/provider";
import type { TodoItem } from "@/lib/todo/types";

// To do of the Noticeboard (docs/base-updates.md, "Avisos"):
//   - Who reads: each update that asks her to confirm and she has not (orange; red once the date has passed).
//   - Who writes: an update sent back from Approvals (changes requested or rejected), and, once the date to confirm has
//     passed, "N have not confirmed" (orange).

export const noticeboardTodo: TodoProvider = {
  key: "noticeboard",
  entryKey: "noticeboard",
  async load({ user, supabase, today, timeZone }) {
    const day = (d: string) => formatDate(d, user.profile.dateFormat, timeZone);
    const rows: TodoItem[] = [];

    const confirm = await supabase.rpc("noticeboard_to_confirm");
    if (confirm.error) throw new Error(confirm.error.message);
    for (const r of (confirm.data ?? []) as { post_id: string; title: string; confirm: Confirm; confirm_by: string | null }[]) {
      const late = Boolean(r.confirm_by && r.confirm_by < today);
      rows.push({
        id: `noticeboard:confirm:${r.post_id}`,
        urgency: late ? "red" : "orange",
        title: `${CONFIRM_TEXT[r.confirm].todo}: ${r.title}`,
        detail: r.confirm_by ? `${late ? "Was due" : "By"} ${day(r.confirm_by)}` : "Noticeboard",
        action: "Open",
        href: `/noticeboard/${r.post_id}`,
        due: r.confirm_by ?? undefined,
      });
    }

    if (!canWrite(user)) return rows;
    const [back, late] = await Promise.all([
      supabase
        .from("noticeboard_posts")
        .select("id, title, status, decision_comment, decided_by_name")
        .eq("author_id", user.id)
        .in("status", ["changes_requested", "rejected"]),
      supabase
        .from("noticeboard_posts")
        .select("id, title, confirm_by")
        .eq("author_id", user.id)
        .eq("status", "published")
        .not("confirm", "is", null)
        .lt("confirm_by", today)
        .gte("confirm_by", addDays(today, -30)),
    ]);
    if (back.error) throw new Error(back.error.message);
    if (late.error) throw new Error(late.error.message);
    for (const r of (back.data ?? []) as { id: string; title: string; status: string; decision_comment: string | null; decided_by_name: string | null }[]) {
      rows.push({
        id: `noticeboard:back:${r.id}`,
        urgency: "orange",
        title: `${r.status === "rejected" ? "Update rejected" : "Changes requested"}: ${r.title}`,
        detail: r.decision_comment ? `"${r.decision_comment}"` : (r.decided_by_name ?? ""),
        action: "Open",
        href: `/noticeboard/${r.id}`,
      });
    }
    const lateRows = (late.data ?? []) as { id: string; title: string; confirm_by: string }[];
    if (lateRows.length) {
      const stats = await supabase.rpc("noticeboard_stats", { p_posts: lateRows.map((r) => r.id) });
      if (stats.error) throw new Error(stats.error.message);
      const by = new Map(((stats.data ?? []) as { post_id: string; reach: number; confirmed: number }[]).map((s) => [s.post_id, s]));
      for (const r of lateRows) {
        const s = by.get(r.id);
        const missing = s ? s.reach - s.confirmed : 0;
        if (missing <= 0) continue;
        rows.push({
          id: `noticeboard:late:${r.id}`,
          urgency: "orange",
          title: `${missing} ${missing === 1 ? "has" : "have"} not confirmed: ${r.title}`,
          detail: `Was due ${day(r.confirm_by)}`,
          action: "See who",
          href: `/noticeboard/${r.id}`,
          due: r.confirm_by,
        });
      }
    }
    return rows;
  },
};

function addDays(day: string, n: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
