import "server-only";
import { AUTH } from "@/lib/auth/codes";
import { peopleICheck, readDocumentsOf, readExceptions, readPending, readPeople, readTypes, readWaiting } from "@/lib/documents/read";
import { CHECK_RED_DAYS, daysBetween, type Area } from "@/lib/documents/types";
import { linesOf, readTraining } from "@/lib/training/read";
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
  } else if (item.rule.pending) {
    // The details came from the bulk upload of the team: only the file is missing (Irene, 18/12/2026).
    const p = item.rule.pending;
    title = `${name}: card to upload`;
    detail = [p.number ? `Number ${p.number}` : null, p.expiresOn ? `valid until ${p.expiresOn}` : null].filter(Boolean).join(", ") || "Required";
    action = "Upload the card";
  } else {
    title = `${name} missing`;
    detail = "Required";
  }
  return { id: `my-documents:${item.key}`, urgency, title, detail, action, href: "/master-data/my-documents", due: exp };
}

export const myDocumentsTodo: TodoProvider = {
  key: "my-documents",
  entryKey: "my-documents",
  // Her coordinator sees it in her file (Follow-up).
  forPerson: { how: "as-her", href: (_item, p) => `/master-data/the-team/${p.id}` },
  async load({ user, today }) {
    if (!user.service) return [];
    const [types, people, docs, exceptions, pending] = await Promise.all([
      readTypes(user.service.id),
      readPeople(user.service.id, [user.id]),
      readDocumentsOf([user.id]),
      readExceptions([user.id]),
      readPending([user.id]),
    ]);
    const self = people[0];
    if (!self) return [];
    return personItems(types, docs, self.roles, exceptions, today, pending, self.flags)
      .map((i) => personRow(i, today))
      .filter((r): r is TodoItem => r !== null);
  },
};

// Training is the same engine (docs/base-training.md): the same rows for who checks it, with its own words and pages.
const AREAS = {
  document: { key: "documents", one: "document", many: "documents", page: "/master-data/documents" },
  training: { key: "training", one: "certificate", many: "certificates", page: "/people/training" },
} as const;

function teamTodo(area: Area): TodoProvider {
  const words = AREAS[area];
  return {
    key: words.key,
    entryKey: words.key,
    // "To check" is hers; who has missing or expired things is for her to follow (Service overview).
    watches: true,
    async load({ user, today }) {
      if (!user.service) return [];
      const [people, waiting] = await Promise.all([peopleICheck(user), readWaiting(user.service.id, area)]);
      const mine = new Set(people.map((p) => p.id));
      const rows: TodoItem[] = [];

      const toCheck = waiting.filter((d) => mine.has(d.personId));
      if (toCheck.length) {
        const oldest = toCheck[0].createdAt.slice(0, 10);
        const days = daysBetween(oldest, today);
        rows.push({
          id: `${words.key}:to-check`,
          urgency: days >= CHECK_RED_DAYS ? "red" : "orange",
          title: toCheck.length === 1 ? `1 ${words.one} to check` : `${toCheck.length} ${words.many} to check`,
          detail: days > 0 ? `The oldest, ${days} ${days === 1 ? "day" : "days"} ago` : "Uploaded today",
          action: "Check",
          href: words.page,
          due: oldest,
          count: toCheck.length,
        });
      }

      // Missing or expired (required), without a new one waiting. People of her own level or above are already left
      // out by peopleICheck (lib/team/levels.ts): only the Service Admin sees them. SERVICE.ALL_DATA only widens it
      // from her own educators to all of them.
      const all = user.authorizations.has(AUTH.SERVICE_ALL_DATA);
      const seen = people;
      const ids = seen.map((p) => p.id);
      let itemsOf: (p: (typeof people)[number]) => DocItem[];
      if (area === "training") {
        // Our courses completed count too.
        const data = await readTraining(user.service.id, ids);
        itemsOf = (p) => linesOf(data, p, today).flatMap((l) => (l.item ? [l.item] : []));
      } else {
        const [types, docs, exceptions] = await Promise.all([readTypes(user.service.id), readDocumentsOf(ids), readExceptions(ids)]);
        itemsOf = (p) =>
          personItems(
            types,
            docs.filter((d) => d.personId === p.id),
            p.roles,
            exceptions.filter((e) => e.personId === p.id),
            today,
            [],
            p.flags,
          );
      }
      const problems = seen.flatMap((p) =>
        itemsOf(p)
          .filter((i) => !i.other && i.rule.required && !i.standing.waiting && (i.standing.state === "missing" || i.standing.state === "expired"))
          .map((i) => ({ person: p, item: i })),
      );
      if (problems.length === 0) return rows;
      if (all) {
        const names = [...new Set(problems.map((p) => p.person.name))];
        const what = area === "training" ? "training" : "documents";
        rows.push({
          id: `${words.key}:team`,
          urgency: "red",
          title:
            names.length === 1
              ? `1 person with missing or expired ${what}`
              : `${names.length} people with missing or expired ${what}`,
          detail: names.slice(0, 3).join(", ") + (names.length > 3 ? "…" : ""),
          action: "Open",
          href: `${words.page}?tab=people`,
          count: names.length,
          scope: "watch",
        });
      } else {
        for (const { person, item } of problems) {
          rows.push({
            id: `${words.key}:${person.id}:${item.key}`,
            urgency: "red",
            title: `${person.name}: ${item.rule.name} ${item.standing.state === "expired" ? "expired" : "missing"}`,
            detail: "Your educator · required",
            action: "Open",
            href: area === "training" ? `${words.page}?tab=people` : `/master-data/the-team/${person.id}`,
            due: item.standing.current?.expiresOn ?? undefined,
            scope: "watch",
          });
        }
      }
      return rows;
    },
  };
}

export const documentsTodo = teamTodo("document");
export const trainingTodo = teamTodo("training");
