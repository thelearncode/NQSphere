import "server-only";
import { formatDate } from "@/lib/date-format";
import { readHidden } from "@/lib/children/read";
import { childStatus, type ChildAccess } from "@/lib/children/types";
import type { TodoItem } from "@/lib/todo/types";
import type { TodoProvider } from "@/lib/todo/provider";

// To do of Children (docs/base-ninos-padres.md, point 6). Calculated at the moment from the tables, never stored:
//   - for who changes the child (the Service Admin, her coordinators): a child without an emergency contact (red),
//     without a parent or guardian (red), without days with an educator (orange);
//   - for who sees the child (also her educator): a child who is leaving, with the last day (orange);
//   - for who changes them: one row with the parents and guardians who are not in the app (orange).

type Care = { child_id: string; educator_name: string; starts_on: string; ends_on: string | null };
type Link = { child_id: string; contact_id: string; parent_guardian: boolean; emergency_contact: boolean };

export const childrenTodo: TodoProvider = {
  key: "children",
  entryKey: "children",
  // For her coordinator (Follow-up): the children she cares for who are leaving. What a coordinator completes in the file
  // of a child (emergency contact, parents) is not hers.
  forPerson: {
    how: "own",
    async load({ supabase, user, today, timeZone }, person) {
      const { data: children, error } = await supabase.from("children").select("id, first_name, last_name").is("archived_at", null).order("first_name");
      if (error) throw new Error(error.message);
      const ids = (children ?? []).map((c) => c.id as string);
      if (ids.length === 0) return [];
      const care = await supabase.rpc("children_care", { p_children: ids });
      if (care.error) throw new Error(care.error.message);
      const rows = ((care.data ?? []) as (Care & { educator_id: string })[]).filter((r) => r.educator_id === person.id);
      const f = (d: string) => formatDate(d, user.profile.dateFormat, timeZone);
      const items: TodoItem[] = [];
      for (const c of children ?? []) {
        const id = c.id as string;
        const mine = rows.filter((r) => r.child_id === id);
        if (mine.length === 0) continue;
        const { status, day } = childStatus(mine.map((r) => ({ startsOn: r.starts_on, endsOn: r.ends_on })), today);
        if (status !== "leaving" || !day) continue;
        items.push({
          id: `children-person:leaving:${id}`,
          urgency: "orange",
          title: `${c.first_name} is leaving`,
          detail: `Last day ${f(day)}`,
          action: "Open",
          href: `/master-data/children/${id}`,
          due: day,
        });
      }
      return items;
    },
  },
  async load({ supabase, user, today, timeZone }) {
    const { data: children, error } = await supabase.from("children").select("id, first_name, last_name").order("first_name");
    if (error) throw new Error(error.message);
    const ids = (children ?? []).map((c) => c.id as string);
    if (ids.length === 0) return [];
    const [access, care, links] = await Promise.all([
      supabase.rpc("children_access", { p_children: ids }),
      supabase.rpc("children_care", { p_children: ids }),
      supabase.from("child_contacts").select("child_id, contact_id, parent_guardian, emergency_contact").in("child_id", ids),
    ]);
    if (access.error) throw new Error(access.error.message);
    if (care.error) throw new Error(care.error.message);
    if (links.error) throw new Error(links.error.message);
    const accessOf = new Map(((access.data ?? []) as { child_id: string; access: ChildAccess | null }[]).map((r) => [r.child_id, r.access]));
    const careRows = (care.data ?? []) as Care[];
    const linkRows = (links.data ?? []) as Link[];
    const f = (d: string) => formatDate(d, user.profile.dateFormat, timeZone);

    const items: TodoItem[] = [];
    const parentsToInvite = new Set<string>();
    const hidden = await readHidden();
    for (const c of children ?? []) {
      const id = c.id as string;
      const a = accessOf.get(id);
      if (a !== "edit" && a !== "view") continue;
      const name = `${c.first_name} ${c.last_name}`.trim();
      const rows = careRows.filter((r) => r.child_id === id);
      const { status, day } = childStatus(rows.map((r) => ({ startsOn: r.starts_on, endsOn: r.ends_on })), today);
      if (status === "left") continue;
      const href = `/master-data/children/${id}`;
      const educators = [...new Set(rows.filter((r) => !r.ends_on || r.ends_on >= today).map((r) => r.educator_name))].join(", ");
      const detail = [name, status === "starting" && day ? `starts ${f(day)}` : null].filter(Boolean).join(" · ");
      const mine = linkRows.filter((l) => l.child_id === id);

      if (a === "edit") {
        if (!mine.some((l) => l.emergency_contact)) {
          items.push({ id: `children:no-emergency:${id}`, urgency: "red", title: "Child without an emergency contact", detail, action: "Add", href });
        }
        if (!mine.some((l) => l.parent_guardian)) {
          items.push({ id: `children:no-parent:${id}`, urgency: "red", title: "Child without a parent or guardian", detail, action: "Add", href });
        }
        if (status === "none") {
          items.push({ id: `children:no-care:${id}`, urgency: "orange", title: "Child without days with an educator", detail: name, action: "Add", href });
        }
        // Not who sees nothing of the child (a court order): there is nothing to invite them to for this child.
        for (const l of mine) if (l.parent_guardian && !hidden.has(`${l.contact_id}:${id}`)) parentsToInvite.add(l.contact_id);
      }
      if (status === "leaving" && day) {
        items.push({
          id: `children:leaving:${id}`,
          urgency: "orange",
          title: `${c.first_name} is leaving`,
          detail: [`Last day ${f(day)}`, educators].filter(Boolean).join(" · "),
          action: "Open",
          href,
          due: day,
        });
      }
    }

    // Parents and guardians of current children, not in the app (no login, or invited and not accepted).
    if (parentsToInvite.size) {
      // An archived adult is not asked to be invited.
      const gone = await supabase.from("contacts").select("id").not("archived_at", "is", null);
      if (gone.error) throw new Error(gone.error.message);
      for (const g of gone.data) parentsToInvite.delete(g.id as string);
      const contactIds = [...parentsToInvite];
      const logins = await supabase.rpc("contacts_login", { p_contacts: contactIds });
      if (logins.error) throw new Error(logins.error.message);
      const inApp = new Set(((logins.data ?? []) as { contact_id: string; status: string }[]).filter((l) => l.status !== "invited").map((l) => l.contact_id));
      const notIn = contactIds.filter((id) => !inApp.has(id));
      if (notIn.length) {
        items.push({
          id: "children:parents-not-in-app",
          urgency: "orange",
          title: notIn.length === 1 ? "1 parent is not in the app" : `${notIn.length} parents are not in the app`,
          detail: "Invite them from Parents",
          action: "Open",
          href: "/master-data/parents",
          count: notIn.length,
        });
      }
    }
    return items;
  },
};
