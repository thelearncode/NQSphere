import "server-only";
import type { CalendarSource } from "@/lib/calendar/source";
import type { CalendarItem } from "@/lib/calendar/types";
import { recordName } from "@/lib/forms/answers";
import { ADULT_AGE } from "@/lib/forms/dates";
import { DATED_LISTS, readDatedRows, recordDates, type ListSpec } from "@/lib/forms/list-dates";
import { storedAnswers } from "@/lib/forms/read";

// The dates of her lists (Animals, Transport, Digital Devices, Other Adults) on the calendar: every answer that expires
// (a WWC, a registration) and the day someone turns 18 with questions for adults still empty. The same dates as their
// To do (lib/forms/list-dates.ts). Only her own records, not archived.
function listDates(spec: ListSpec): CalendarSource {
  return {
    key: `dates-${spec.kind}`,
    entryKey: spec.entryKey,
    async load(ctx) {
      const read = await readDatedRows(ctx, spec, true);
      if (!read) return [];
      return read.rows.flatMap((r) => {
        const answers = storedAnswers(r.answers);
        const name = recordName(answers, read.shape.nameKey, read.shape.lastNameKey) || "(no name)";
        return recordDates(answers, read.w, ctx.today).map(
          (d, n): CalendarItem => ({
            id: `dates-${spec.kind}:${r.id}:${n}`,
            kind: "due",
            date: d.date,
            title: d.kind === "adult" ? `${name} turns ${ADULT_AGE}` : `${name}: ${d.label} expires`,
            detail: d.kind === "adult" ? `Add: ${d.missing.join(", ")}` : undefined,
            action: "Open",
            href: `/master-data/${spec.path}?open=${r.id}`,
          }),
        );
      });
    },
  };
}

export const myListDates: CalendarSource[] = DATED_LISTS.map(listDates);
