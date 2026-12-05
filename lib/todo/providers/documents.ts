import "server-only";
import { AUTH } from "@/lib/auth/codes";
import { peopleICheck, readDocumentsOf, readExceptions, readPeople, readTypes } from "@/lib/documents/read";
import { CHECK_RED_DAYS, daysBetween } from "@/lib/documents/types";
import { itemUrgency, personItems, type DocItem } from "@/lib/documents/view";
import type { TodoProvider } from "@/lib/todo/provider";
import type { TodoItem } from "@/lib/todo/types";

// To do of Documents (Irene, 04-05/12/2026; docs/base-documentos.md):
//   - The person: one row per document (orange 30 days before it expires; red expired, missing if required, or sent
//     back).
//   - Who checks: one row "N documents to check" (red when the oldest is CHECK_RED_DAYS days old, like Approvals).
//   - The coordinator: one row per required document missing or expired of her educators. The Service Admin
//     (SERVICE.ALL_DATA): one row for the whole team.

function personRow(item: DocItem, today: string): TodoItem | null {
  const urgency = itemUrgency(item);
  if (!urgency) return null;
  const s = item.standing;
  const name = item.rule.name;
  const exp = s.current?.expiresOn ?? undefined;
  let title: string;
  let detail: string;
  let action = "Upload";
  if (s.sentBack) {
    title = `${name} sent back`;
    detail = s.sentBack.comment ? `"${s.sentBack.comment}"` : "Upload it again";
    action = "Upload again";
  } else if (s.state === "expired") {
    title = `${name} has expired`;
    detail = "Upload the new one";
  } else if (s.state === "soon" && exp) {
    const days = daysBetween(today, exp);
    title = `${name} expires ${days === 0 ? "today" : `in ${days} day${days === 1 ? "" : "s"}`}`;
    detail = "Upload the new one";
  } else {
    title = `${name} missing`;
    detail = "Required";
  }
  return { id: `my-documents:${item.key}`, urgency, title, detail, action, href: "/master-data/my-documents", due: exp };
}

export const myDocumentsTodo: TodoProvider = {
  key: "my-documents",
  entryKey: "my-documents",
  async load({ user, today }) {
    if (!user.service) return [];
    const [types, people, docs, exceptions] = await Promise.all([
      readTypes(user.service.id),
      readPeople(user.service.id, [user.id]),
      readDocumentsOf([user.id]),
      readExceptions([user.id]),
    ]);
    const self = people[0];
    if (!self) return [];
    return personItems(types, docs, self.roles, exceptions, today)
      .map((i) => personRow(i, today))
      .filter((r): r is TodoItem => r !== null);
  },
};

export const documentsTodo: TodoProvider = {
  key: "documents",
  entryKey: "documents",
  async load({ user, supabase, today }) {
    if (!user.service) return [];
    const [types, people, waiting] = await Promise.all([
      readTypes(user.service.id),
      peopleICheck(user),
      supabase
        .from("team_documents")
        .select("person_id, created_at")
        .eq("service_id", user.service.id)
        .eq("status", "to_check")
        .order("created_at"),
    ]);
    if (waiting.error) throw new Error(waiting.error.message);
    const mine = new Set(people.map((p) => p.id));
    const rows: TodoItem[] = [];

    const toCheck = (waiting.data ?? []).filter((d) => mine.has(d.person_id as string));
    if (toCheck.length) {
      const oldest = (toCheck[0].created_at as string).slice(0, 10);
      const days = daysBetween(oldest, today);
      rows.push({
        id: "documents:to-check",
        urgency: days >= CHECK_RED_DAYS ? "red" : "orange",
        title: toCheck.length === 1 ? "1 document to check" : `${toCheck.length} documents to check`,
        detail: days > 0 ? `The oldest, ${days} ${days === 1 ? "day" : "days"} ago` : "Uploaded today",
        action: "Check",
        href: "/master-data/documents",
        due: oldest,
        count: toCheck.length,
      });
    }

    // Missing or expired (required), without a new one waiting.
    const ids = people.map((p) => p.id);
    const [docs, exceptions] = await Promise.all([readDocumentsOf(ids), readExceptions(ids)]);
    const problems = people.flatMap((p) =>
      personItems(
        types,
        docs.filter((d) => d.personId === p.id),
        p.roles,
        exceptions.filter((e) => e.personId === p.id),
        today,
      )
        .filter((i) => !i.other && i.rule.required && !i.standing.waiting && (i.standing.state === "missing" || i.standing.state === "expired"))
        .map((i) => ({ person: p, item: i })),
    );
    if (problems.length === 0) return rows;
    if (user.authorizations.has(AUTH.SERVICE_ALL_DATA)) {
      const names = [...new Set(problems.map((p) => p.person.name))];
      rows.push({
        id: "documents:team",
        urgency: "red",
        title:
          names.length === 1
            ? "1 person with missing or expired documents"
            : `${names.length} people with missing or expired documents`,
        detail: names.slice(0, 3).join(", ") + (names.length > 3 ? "…" : ""),
        action: "Open",
        href: "/master-data/documents?tab=people",
        count: names.length,
      });
    } else {
      for (const { person, item } of problems) {
        rows.push({
          id: `documents:${person.id}:${item.key}`,
          urgency: "red",
          title: `${person.name}: ${item.rule.name} ${item.standing.state === "expired" ? "expired" : "missing"}`,
          detail: "Your educator · required",
          action: "Open",
          href: `/master-data/the-team/${person.id}`,
          due: item.standing.current?.expiresOn ?? undefined,
        });
      }
    }
    return rows;
  },
};
