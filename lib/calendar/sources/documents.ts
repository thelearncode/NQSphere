import "server-only";
import type { CalendarSource } from "@/lib/calendar/source";
import type { CalendarItem } from "@/lib/calendar/types";
import { readDocumentsOf, readExceptions, readPeople, readTypes } from "@/lib/documents/read";
import { personItems } from "@/lib/documents/view";

// My Documents on the calendar: the day each of her documents expires (the one that counts: the last confirmed). The
// same list as My Documents and its To do (lib/documents/view.ts), so they never say different things.
export const myDocumentsDates: CalendarSource = {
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
    return personItems(types, docs, self.roles, exceptions, today, [], self.flags).flatMap((item): CalendarItem[] => {
      const s = item.standing;
      const date = s.current?.expiresOn;
      if (!date) return [];
      return [
        {
          id: `my-documents:${item.key}`,
          kind: "due",
          date,
          title: `${item.rule.name} expires`,
          detail: s.waiting ? "A new one is being checked." : undefined,
          // "Other documents" are not replaced: a new one is another document (docs/base-documentos.md).
          action: s.waiting || item.other ? "Open" : "Upload the new one",
          href: "/master-data/my-documents",
        },
      ];
    });
  },
};
